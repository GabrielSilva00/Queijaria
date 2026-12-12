import Image from "next/image";
import Link from "next/link";

export function Brand({ logo = "", name = "Queijaria DalBello" }: { logo?: string; name?: string }) {
  const source = logo.trim() || (/dal\s*bello/i.test(name) ? "/images/dalbello-logo.jpeg" : "");
  return <Link href="/" className="brand" aria-label={name + " — início"}>
    {source ? <Image className="brand-art" src={source} width={144} height={65}
      sizes="(max-width: 900px) 112px, 144px" alt="" />
      : <><Image src="/mark.svg" width={43} height={43} alt="" /><strong>{name}</strong></>}
  </Link>;
}
