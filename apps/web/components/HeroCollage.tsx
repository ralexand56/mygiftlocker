import { CalendarHeart, Heart, Ruler, Users } from "lucide-react";
import { ClayGift } from "./ClayGift";

export function HeroCollage() {
  return (
    <div aria-hidden className="relative aspect-square w-full max-w-[510px] justify-self-center">
      <div className="clay-aqua clay-landscape absolute inset-[3%] rounded-[19%]">
        <div className="clay-mint absolute -bottom-[15%] -left-[12%] h-[44%] w-[62%] rounded-[48%]" />
        <ClayGift className="absolute top-[19%] left-[24%] w-[52%] -rotate-6" />
      </div>
      <div className="clay-surface absolute top-[5%] left-0 grid h-[22%] w-[22%] -rotate-9 place-items-center rounded-[28%]">
        <CalendarHeart className="h-[42%] w-[42%] text-plum" strokeWidth={1.7} />
      </div>
      <div className="clay-peach absolute right-0 bottom-[9%] grid h-[23%] w-[23%] rotate-8 place-items-center rounded-[30%]">
        <Heart className="h-[42%] w-[42%] text-ink" strokeWidth={1.7} />
      </div>
      <div className="clay-mint absolute bottom-[5%] left-[1%] grid h-[19%] w-[19%] rotate-8 place-items-center rounded-[30%]">
        <Ruler className="h-[42%] w-[42%] text-plum" strokeWidth={1.7} />
      </div>
      <div className="clay-surface absolute top-[7%] right-[1%] grid h-[17%] w-[17%] rotate-12 place-items-center rounded-[30%]">
        <Users className="h-[43%] w-[43%] text-plum" strokeWidth={1.7} />
      </div>
      <span className="clay absolute right-[9%] top-[35%] h-[8%] w-[8%] [--clay:#f9e5b7]" />
      <span className="clay absolute left-[11%] top-[43%] h-[6%] w-[6%] [--clay:#d4e3d1]" />
    </div>
  );
}
