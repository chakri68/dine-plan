export default function CookLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="-mt-6 -mx-4 min-h-screen bg-white px-4 py-6 dark:bg-zinc-950">
      <div className="mx-auto max-w-2xl">{children}</div>
    </div>
  );
}
