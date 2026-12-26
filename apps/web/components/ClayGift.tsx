/** Decorative molded gift, shared by the landing page and upcoming-event card. */
export function ClayGift({ className = "" }: { className?: string }) {
  return (
    <div aria-hidden className={`[container-type:inline-size] ${className}`}>
      <div className="clay-gift">
        <span className="clay-gift-loop left" />
        <span className="clay-gift-loop right" />
        <span className="clay-gift-box" />
        <span className="clay-gift-lid" />
        <span className="clay-gift-ribbon" />
        <span className="clay-gift-knot" />
      </div>
    </div>
  );
}
