export default function LoginLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen flex items-center justify-center grain-bg p-4"
      style={{
        background: `
          radial-gradient(ellipse at 30% 20%, oklch(0.42 0.16 30 / 0.06) 0%, transparent 60%),
          radial-gradient(ellipse at 70% 80%, oklch(0.5 0.05 100 / 0.04) 0%, transparent 50%),
          var(--background)
        `,
      }}
    >
      <div className="w-full animate-fade-slide-up flex justify-center">{children}</div>
    </div>
  );
}
