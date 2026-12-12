// UltraViolet V.1 - gestionnaire des 6 extensions (activer / desactiver). Ne contient aucun effet :
// les effets restent dans les panneaux d'After Effects et de Premiere Pro.
// Compilation : csc /target:winexe /out:"UltraViolet Manager.exe" UltraPrismManager.cs
// Ligne de commande : "UltraViolet Manager.exe" --etat   (liste l'etat sans ouvrir de fenetre)
using System;
using System.Diagnostics;
using System.Drawing;
using System.IO;
using System.Text.RegularExpressions;
using System.Windows.Forms;

static class UltraPrismManager
{
    class Ext { public string Dossier, Nom, Role, Hotes; public Color Couleur; public Ext(string d, string n, string r, string h, int c) { Dossier = d; Nom = n; Role = r; Hotes = h; Couleur = Color.FromArgb(c); } }
    static readonly Ext[] EXTS = {
        new Ext("VioletCypher", "Violet Cypher", "Motion design et découpes vidéo", "After Effects", unchecked((int)0xFF7B2FF7)),
        new Ext("UltraJaune", "UltraJaune", "Animations de chibi", "Premiere Pro + After Effects", unchecked((int)0xFFF8E6C2)),
        new Ext("Infrarouge", "Infra-Rouge", "Zooms et mouvements de caméra", "Premiere Pro", unchecked((int)0xFFFC7AA8)),
        new Ext("UltraBleu", "Ultra Bleu", "Effets et transitions audio", "Premiere Pro", unchecked((int)0xFF29E3DB)),
        new Ext("InfraOrange", "Infra-Orange", "Cases manga animées", "After Effects", unchecked((int)0xFFFB9D27)),
        new Ext("InfraVert", "Infra-Vert", "Étalonnage, 53 LUT, palette", "Premiere Pro + After Effects", unchecked((int)0xFF96BE71)),
    };
    static string AppData { get { return Environment.GetFolderPath(Environment.SpecialFolder.ApplicationData); } }
    static string Actives { get { return Path.Combine(AppData, @"Adobe\CEP\extensions"); } }
    static string Rangees { get { return Path.Combine(AppData, @"Adobe\CEP\extensions_desactivees (Ultra Prism)"); } }

    static string Etat(Ext e) {
        if (Directory.Exists(Path.Combine(Actives, e.Dossier))) return "active";
        if (Directory.Exists(Path.Combine(Rangees, e.Dossier))) return "desactivee";
        return "absente";
    }
    static string Version(Ext e) {
        foreach (string b in new[] { Actives, Rangees }) {
            string m = Path.Combine(b, e.Dossier, @"CSXS\manifest.xml");
            if (File.Exists(m)) { var r = Regex.Match(File.ReadAllText(m), "ExtensionBundleVersion=\"([^\"]+)\""); if (r.Success) return r.Groups[1].Value; }
        }
        return "";
    }
    static bool AdobeOuvert() {
        foreach (string n in new[] { "AfterFX", "Adobe Premiere Pro" }) if (Process.GetProcessesByName(n).Length > 0) return true;
        return false;
    }
    // deplace le dossier de l'extension (rien n'est supprime) ; renvoie un message d'erreur ou null
    static string Basculer(Ext e, bool activer) {
        string src = Path.Combine(activer ? Rangees : Actives, e.Dossier), dst = Path.Combine(activer ? Actives : Rangees, e.Dossier);
        try {
            if (!Directory.Exists(src)) return "Dossier introuvable : " + src;
            if (Directory.Exists(dst)) return "Un dossier du même nom existe déjà : " + dst;
            Directory.CreateDirectory(Path.GetDirectoryName(dst));
            Directory.Move(src, dst);
            return null;
        } catch (Exception ex) { return "Impossible de déplacer le dossier (ferme After Effects et Premiere Pro, puis réessaie).\n" + ex.Message; }
    }

    [STAThread]
    static int Main(string[] args) {
        if (args.Length > 0 && args[0] == "--etat") {
            foreach (var e in EXTS) Console.WriteLine(e.Nom + " : " + Etat(e) + (Version(e) != "" ? " (v" + Version(e) + ")" : ""));
            Console.WriteLine("Adobe ouvert : " + (AdobeOuvert() ? "oui" : "non"));
            return 0;
        }
        Application.EnableVisualStyles();
        Application.Run(new Fenetre());
        return 0;
    }

    class Fenetre : Form {
        static readonly Color FOND = Color.FromArgb(13, 10, 20), CARTE = Color.FromArgb(27, 24, 36), TRAIT = Color.FromArgb(48, 43, 60), TEXTE = Color.FromArgb(242, 239, 248), GRIS = Color.FromArgb(164, 158, 176), LAVANDE = Color.FromArgb(184, 166, 230), VERT = Color.FromArgb(111, 219, 160);
        readonly TableLayoutPanel liste = new TableLayoutPanel();
        readonly Label info = new Label();
        public Fenetre() {
            Text = "UltraViolet"; BackColor = FOND; ForeColor = TEXTE; Font = new Font("Segoe UI", 10f);
            FormBorderStyle = FormBorderStyle.FixedSingle; MaximizeBox = false; StartPosition = FormStartPosition.CenterScreen; ClientSize = new Size(620, 560);
            try { Icon = Icon.ExtractAssociatedIcon(Application.ExecutablePath); } catch { }
            var titre = new Label { Text = "UltraViolet", Font = new Font("Georgia", 20f, FontStyle.Bold), ForeColor = TEXTE, AutoSize = true, Location = new Point(22, 16) };
            var sous = new Label { Text = "Active ou désactive chaque extension. Rien n'est supprimé : une extension désactivée est simplement rangée de côté.", ForeColor = GRIS, Location = new Point(24, 56), Size = new Size(570, 40) };
            liste.Location = new Point(20, 100); liste.Size = new Size(580, 360); liste.ColumnCount = 1; liste.BackColor = FOND; liste.AutoScroll = true;
            info.Location = new Point(24, 470); info.Size = new Size(570, 44); info.ForeColor = GRIS;
            var dossier = Bouton("Ouvrir le dossier des extensions", 220); dossier.Location = new Point(22, 516);
            dossier.Click += (s, a) => { try { Directory.CreateDirectory(Actives); Process.Start("explorer.exe", "\"" + Actives + "\""); } catch { } };
            var maj = Bouton("Actualiser", 110); maj.Location = new Point(250, 516); maj.Click += (s, a) => Remplir();
            Controls.AddRange(new Control[] { titre, sous, liste, info, dossier, maj });
            Remplir();
        }
        Button Bouton(string t, int w) {
            var b = new Button { Text = t, Width = w, Height = 32, FlatStyle = FlatStyle.Flat, BackColor = CARTE, ForeColor = TEXTE, Cursor = Cursors.Hand };
            b.FlatAppearance.BorderColor = TRAIT; return b;
        }
        void Remplir() {
            liste.SuspendLayout(); liste.Controls.Clear(); liste.RowStyles.Clear(); liste.RowCount = 0;
            foreach (var e in EXTS) {
                var ext = e; string et = Etat(e), v = Version(e);
                var p = new Panel { Width = 556, Height = 54, BackColor = CARTE, Margin = new Padding(0, 0, 0, 6) };
                var pastille = new Panel { BackColor = e.Couleur, Location = new Point(12, 15), Size = new Size(24, 24) };
                var nom = new Label { Text = e.Nom + (v != "" ? "  v" + v : ""), Font = new Font("Segoe UI Semibold", 10.5f), ForeColor = TEXTE, Location = new Point(48, 7), AutoSize = true };
                var role = new Label { Text = e.Role + " · " + e.Hotes, ForeColor = GRIS, Font = new Font("Segoe UI", 8.5f), Location = new Point(48, 29), AutoSize = true };
                var etat = new Label { Text = et == "active" ? "● activée" : (et == "desactivee" ? "○ désactivée" : "absente"), ForeColor = et == "active" ? VERT : GRIS, Location = new Point(340, 18), Size = new Size(96, 20) };
                var b = Bouton(et == "active" ? "Désactiver" : "Activer", 100); b.Location = new Point(444, 11); b.Enabled = et != "absente";
                if (et != "active") { b.BackColor = LAVANDE; b.ForeColor = FOND; }
                b.Click += (s, a) => {
                    if (AdobeOuvert() && MessageBox.Show("After Effects ou Premiere Pro est ouvert. Ferme-les d'abord pour que le changement marche.\n\nContinuer quand même ?", "UltraViolet", MessageBoxButtons.YesNo, MessageBoxIcon.Warning) != DialogResult.Yes) return;
                    string err = Basculer(ext, Etat(ext) != "active");
                    if (err != null) MessageBox.Show(err, "UltraViolet", MessageBoxButtons.OK, MessageBoxIcon.Error);
                    else info.Text = ext.Nom + (Etat(ext) == "active" ? " est activée." : " est désactivée.") + " Relance After Effects / Premiere Pro pour voir le changement.";
                    Remplir();
                };
                p.Controls.AddRange(new Control[] { pastille, nom, role, etat, b });
                liste.Controls.Add(p);
            }
            liste.ResumeLayout();
            if (info.Text == "") info.Text = AdobeOuvert() ? "After Effects ou Premiere Pro est ouvert : ferme-les avant d'activer ou de désactiver." : "Les changements s'appliquent au prochain lancement d'After Effects ou de Premiere Pro.";
        }
    }
}
