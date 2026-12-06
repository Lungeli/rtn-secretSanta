import "./globals.css";

export const metadata = {
  title: "RTN FG Secret Santa",
  description: "Private, serverless Secret Santa draws. No accounts, no database.",
  referrer: "no-referrer",
};

export const viewport = { width: "device-width", initialScale: 1 };

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body className="font-sans text-navy antialiased">
        <main className="mx-auto min-h-screen w-full max-w-md">{children}</main>
      </body>
    </html>
  );
}
