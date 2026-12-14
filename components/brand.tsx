import Image from "next/image";
import Link from "next/link";

const dalbelloArtwork = "/images/dalbello-logo.png";

export function brandArtwork(logo: string, name: string) {
  const selected = logo.trim();
  if (selected === "/images/dalbello-logo.jpeg") return dalbelloArtwork;
  return selected || (/dal\s*bello/i.test(name) ? dalbelloArtwork : "");
}

export function Brand({ logo = "", name = "Queijaria DalBello" }: { logo?: string; name?: string }) {
  const source = brandArtwork(logo, name);
  return <Link href="/" className="brand" aria-label={name + " — início"}>
    {source ? <Image className="brand-art" src={source} width={144} height={65}
      sizes="(max-width: 900px) 112px, 144px" alt="" />
      : <><Image src="/mark.svg" width={43} height={43} alt="" /><strong>{name}</strong></>}
  </Link>;
}
