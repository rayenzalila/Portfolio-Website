/** Fixed, decorative backdrop: the 8px baseline grid and a static film grain. CSS only. */
export function Background() {
  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 -z-10 print:hidden">
      <div className="rz-grid absolute inset-0" />
      <div className="rz-grain absolute inset-0" />
    </div>
  );
}
