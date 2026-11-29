// @vitest-environment jsdom
import * as React from "react";
import { describe, it, expect, vi, afterEach } from "vitest";
import { render, screen, cleanup, fireEvent } from "@testing-library/react";
import { LandingClient } from "./landing/landing-client";

vi.mock("next/link", () => ({
  default: ({ href, children, ...props }: { href: string; children: React.ReactNode }) => (
    <a href={href} {...props}>
      {children}
    </a>
  ),
}));

vi.mock("next/image", () => ({
  default: ({ src, alt, ...props }: { src: string; alt: string }) => (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={src} alt={alt} {...props} />
  ),
}));

vi.mock("@/components/theme-toggle", () => ({
  ThemeToggle: () => <button data-testid="theme-toggle">Theme</button>,
}));

afterEach(cleanup);

describe("Landing Page Components & User Flow", () => {
  it("renders the landing page with main branding, hero, and antislop copy", () => {
    render(<LandingClient isLoggedIn={false} />);

    // Brand and Hero Headline
    expect(screen.getAllByText("Dompetku").length).toBeGreaterThan(0);
    expect(
      screen.getByText(/Keuanganmu Rapi Seketika/i)
    ).toBeDefined();

    // CTA button
    const ctas = screen.getAllByText(/Mulai Coba Gratis 7 Hari/i);
    expect(ctas.length).toBeGreaterThan(0);

    // Differentiator / Reality Check section
    expect(
      screen.getByText(/Bukan Aplikasi Finansial Ribet tapi Asisten & Penasihat/i)
    ).toBeDefined();
    expect(screen.getAllByText(/Foto struk & voice note 3 detik/i).length).toBeGreaterThan(0);
  });

  it("allows toggling balance privacy (hide/show) in phone preview", () => {
    render(<LandingClient isLoggedIn={false} />);

    // Initial balance should be visible in IDR format
    const balanceRegex = /Rp14\.850\.000/i;
    expect(screen.getAllByText(balanceRegex).length).toBeGreaterThan(0);

    // Find Eye button
    const toggleBtn = screen.getByLabelText(/Sembunyikan Saldo/i);
    fireEvent.click(toggleBtn);

    // Balance should now be masked with dots
    expect(screen.getAllByText("••••••••").length).toBeGreaterThan(0);

    // Click again to unmask
    const showBtn = screen.getByLabelText(/Tampilkan Saldo/i);
    fireEvent.click(showBtn);
    expect(screen.getAllByText(balanceRegex).length).toBeGreaterThan(0);
  });

  it("switches interactive demo tabs between Scan Struk, Voice Note, and Mode Gajian", () => {
    render(<LandingClient isLoggedIn={false} />);

    // Initially on Scan Struk
    expect(screen.getByText(/1\. Scan Struk AI/i)).toBeDefined();
    expect(screen.getByText(/Indomaret Point Tebet Raya/i)).toBeDefined();

    // Switch to Voice Note
    const voiceTab = screen.getByText(/2\. Voice Note AI/i);
    fireEvent.click(voiceTab);
    expect(screen.getByText(/Rekaman Pesan Suara/i)).toBeDefined();
    expect(screen.getAllByText(/Mie Ayam/i).length).toBeGreaterThan(0);

    // Switch to Mode Gajian
    const gajianTab = screen.getByText(/3\. Mode Gajian/i);
    fireEvent.click(gajianTab);
    expect(screen.getByText(/Geser untuk Menguji Nominal Gajianmu/i)).toBeDefined();
    expect(screen.getAllByText(/Kebutuhan Pokok/i).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/Saldo Bebas Jajan/i).length).toBeGreaterThan(0);
  });

  it("renders Ruby AI chat scenarios and allows switching questions", () => {
    render(<LandingClient isLoggedIn={false} />);

    // Default question is gadget
    expect(screen.getByText(/Aman gak kalau aku beli smartphone baru/i)).toBeDefined();
    expect(screen.getByText(/Kurang disarankan minggu ini \(Waspada\)/i)).toBeDefined();

    // Click another scenario: "Bulan ini boncos di mana?"
    const boncosBtn = screen.getByText(/Bulan ini boncos di mana\?/i);
    fireEvent.click(boncosBtn);

    expect(screen.getByText(/pengeluaran terbesarku bocor di mana\?/i)).toBeDefined();
  });

  it("displays unified 2-card pricing (Basic & Pro) with strikethrough prices, period toggle, and best seller badge", () => {
    render(<LandingClient isLoggedIn={false} />);

    // Basic (Rp0)
    expect(screen.getByText("Basic")).toBeDefined();
    expect(screen.getByText("Rp0")).toBeDefined();
    expect(screen.getByText(/Tanpa biaya selamanya/i)).toBeDefined();

    // Default Pro is 12 Bulan with Best Seller badge and strikethrough Rp240.000
    expect(screen.getByText(/Best Seller/i)).toBeDefined();
    expect(screen.getByText("Rp240.000")).toBeDefined();
    expect(screen.getByText("Rp99.000")).toBeDefined();
    expect(screen.getByText(/Rp271/i)).toBeDefined();
    expect(screen.getByText(/Pilih Pro 12 Bulan/i)).toBeDefined();

    // Switch to 1 Bulan: strikethrough Rp20.000, current Rp15.000
    const btn1Bulan = screen.getByRole("button", { name: "1 Bulan" });
    fireEvent.click(btn1Bulan);
    expect(screen.getByText("Rp20.000")).toBeDefined();
    expect(screen.getByText("Rp15.000")).toBeDefined();
    expect(screen.getByText(/Pilih Pro 1 Bulan/i)).toBeDefined();

    // Switch to 6 Bulan: strikethrough Rp120.000, current Rp50.000
    const btn6Bulan = screen.getByRole("button", { name: "6 Bulan" });
    fireEvent.click(btn6Bulan);
    expect(screen.getByText("Rp120.000")).toBeDefined();
    expect(screen.getByText("Rp50.000")).toBeDefined();
    expect(screen.getByText(/Pilih Pro 6 Bulan/i)).toBeDefined();
  });

  it("expands and collapses FAQ accordion items", () => {
    render(<LandingClient isLoggedIn={false} />);

    // First question is open by default
    const q1 = screen.getByText(/Apakah Dompetku meminta akses, PIN, atau password mobile banking saya\?/i);
    expect(screen.getByText(/Sama sekali TIDAK\. Dompetku menganut prinsip privasi ketat/i)).toBeDefined();

    // Toggle close
    fireEvent.click(q1);

    // Toggle open question 2 (install PWA)
    const q2 = screen.getByText(/Bagaimana cara memasang \(install\) Dompetku di HP iPhone atau Android\?/i);
    fireEvent.click(q2);
    expect(screen.getByText(/Dompetku dirancang sangat ringan/i)).toBeDefined();
  });

  it("adapts CTA labels when user is already logged in", () => {
    render(<LandingClient isLoggedIn={true} />);

    // Should indicate dashboard opening
    expect(screen.getAllByText(/Buka Dashboard/i).length).toBeGreaterThan(0);
    expect(screen.getByText(/Buka Dompetku Sekarang/i)).toBeDefined();
  });

  it("renders header CTAs for 'Daftar Gratis' and 'Coba Pro Gratis' and verifies section page markers 01-08 are removed", () => {
    render(<LandingClient isLoggedIn={false} />);

    // Header CTAs
    expect(screen.getAllByText(/Daftar Gratis/i).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/Coba Pro Gratis/i).length).toBeGreaterThan(0);

    // Section Page Markers 01-08 must be completely removed as per spec
    expect(screen.queryByText("PAGE 01")).toBeNull();
    expect(screen.queryByText("PAGE 02")).toBeNull();
    expect(screen.queryByText("PAGE 03")).toBeNull();
    expect(screen.queryByText("PAGE 04")).toBeNull();
    expect(screen.queryByText("PAGE 05")).toBeNull();
    expect(screen.queryByText("PAGE 06")).toBeNull();
    expect(screen.queryByText("PAGE 07")).toBeNull();
    expect(screen.queryByText("PAGE 08")).toBeNull();
  });
});
