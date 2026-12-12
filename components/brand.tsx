import Image from "next/image";
import Link from "next/link";

export function Brand({ logo = "", name = "Queijaria DalBello" }: { logo?: string; name?: string }) {
  const dalbello = /dal\s*bello/i.test(name);
  return <Link href="/" className="brand" aria-label={name + " — início"}>
    {logo ? <Image className="brand-art" src={logo} width={132} height={59} alt="" />
      : <><Image src="/mark.svg" width={43} height={43} alt="" />
        <span><strong>{dalbello ? "DalBello" : name}</strong>{dalbello && <small>QUEIJARIA JERSEY</small>}</span></>}
  </Link>;
}
