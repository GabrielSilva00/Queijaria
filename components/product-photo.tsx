import Image from "next/image";
import { ImageIcon } from "lucide-react";

export function ProductPhoto({ src, name, sizes = "(max-width: 650px) 100vw, 33vw" }: { src: string; name: string; sizes?: string }) {
  return <div className="product-photo">
    {src ? <Image src={src} alt={name} fill sizes={sizes} /> : <span><ImageIcon size={20} /> Foto do produto</span>}
  </div>;
}
