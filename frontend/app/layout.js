import "./globals.css";

export const metadata = {
  title: "Collège Horizon – Gestion scolaire",
  description: "Gestion des élèves, des classes, des matières et des notes du Collège Horizon",
};

export default function RootLayout({ children }) {
  return (
    <html lang="fr" className="h-full antialiased">
      <body className="flex min-h-full flex-col bg-slate-100 text-slate-900">{children}</body>
    </html>
  );
}
