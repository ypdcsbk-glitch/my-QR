import { createFileRoute } from "@tanstack/react-router";
import { QrCode, Github, Twitter, Mail, Sparkles, Zap, ShieldCheck } from "lucide-react";
import QRBuilder from "../components/QRBuilder";

export const Route = createFileRoute("/")({
  component: Index,
  head: () => ({
    meta: [
      { title: "QR Forge — Free QR Code Builder with logos & styles" },
      {
        name: "description",
        content:
          "Generate beautiful QR codes for URLs, text, phone, email, and Wi-Fi. Customize colors, add a logo, and download as PNG, SVG, or PDF.",
      },
    ],
  }),
});

function Index() {
  return (
    <div className="min-h-screen bg-gradient-to-b from-background to-muted/40">
      {/* Nav */}
      <header className="sticky top-0 z-30 border-b bg-background/80 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4">
          <a href="#top" className="flex items-center gap-2 font-semibold">
            <span className="grid h-8 w-8 place-items-center rounded-lg bg-primary text-primary-foreground">
              <QrCode className="h-4 w-4" />
            </span>
            QR Forge
          </a>
          <nav className="hidden gap-6 text-sm text-muted-foreground sm:flex">
            <a href="#builder" className="hover:text-foreground">Builder</a>
            <a href="#features" className="hover:text-foreground">Features</a>
            <a href="#about" className="hover:text-foreground">About</a>
          </nav>
          <a
            href="#builder"
            className="rounded-md bg-primary px-3 py-1.5 text-sm font-medium text-primary-foreground hover:bg-primary/90"
          >
            Start
          </a>
        </div>
      </header>

      {/* Hero */}
      <section id="top" className="mx-auto max-w-6xl px-4 pt-16 pb-10 text-center sm:pt-24">
        <div className="mx-auto inline-flex items-center gap-2 rounded-full border bg-background px-3 py-1 text-xs text-muted-foreground">
          <Sparkles className="h-3.5 w-3.5" /> Free · No sign-up · Mobile-first
        </div>
        <h1 className="mt-5 text-4xl font-bold tracking-tight sm:text-6xl">
          Build beautiful QR codes <span className="text-primary">in seconds</span>
        </h1>
        <p className="mx-auto mt-4 max-w-2xl text-base text-muted-foreground sm:text-lg">
          Generate QR codes for URLs, text, phone, email, and Wi-Fi. Customize colors and logos,
          preview live, and download as PNG, SVG, or PDF.
        </p>
      </section>

      {/* Builder */}
      <section id="builder" className="mx-auto max-w-6xl px-4 pb-16">
        <QRBuilder />
      </section>

      {/* Features */}
      <section id="features" className="border-t bg-muted/30">
        <div className="mx-auto grid max-w-6xl gap-6 px-4 py-16 sm:grid-cols-3">
          <Feature
            icon={<Zap className="h-5 w-5" />}
            title="Instant preview"
            text="See your QR code update live as you type and tweak colors."
          />
          <Feature
            icon={<Sparkles className="h-5 w-5" />}
            title="Custom & branded"
            text="Pick colors, add a logo, and choose error correction that scans reliably."
          />
          <Feature
            icon={<ShieldCheck className="h-5 w-5" />}
            title="Private by default"
            text="Everything runs in your browser. Your data never leaves your device."
          />
        </div>
      </section>

      {/* About */}
      <section id="about" className="mx-auto max-w-3xl px-4 py-16 text-center">
        <h2 className="text-3xl font-bold">About QR Forge</h2>
        <p className="mt-4 text-muted-foreground">
          QR Forge is a lightweight, mobile-first QR code builder for makers, marketers, and
          everyday creators. Generate QR codes for any common data type, brand them with your
          colors and logo, and export them in any format you need — all without leaving your
          browser. Your generation history is saved locally on your device for quick access.
        </p>
      </section>

      {/* Footer */}
      <footer className="border-t bg-background">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-4 py-8 sm:flex-row">
          <p className="text-sm text-muted-foreground">
            © {new Date().getFullYear()} QR Forge. Crafted with care.
          </p>
          <div className="flex items-center gap-3 text-muted-foreground">
            <a href="mailto:hello@qrforge.app" className="hover:text-foreground" aria-label="Email">
              <Mail className="h-5 w-5" />
            </a>
            <a href="https://twitter.com" className="hover:text-foreground" aria-label="Twitter">
              <Twitter className="h-5 w-5" />
            </a>
            <a href="https://github.com" className="hover:text-foreground" aria-label="GitHub">
              <Github className="h-5 w-5" />
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}

function Feature({ icon, title, text }: { icon: React.ReactNode; title: string; text: string }) {
  return (
    <div className="rounded-2xl border bg-card p-6 shadow-sm">
      <div className="mb-3 inline-flex h-9 w-9 items-center justify-center rounded-lg bg-primary/10 text-primary">
        {icon}
      </div>
      <h3 className="text-lg font-semibold">{title}</h3>
      <p className="mt-1 text-sm text-muted-foreground">{text}</p>
    </div>
  );
}
