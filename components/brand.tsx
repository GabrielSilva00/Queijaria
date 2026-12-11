import Image from "next/image";
import Link from "next/link";

export function Brand({ logo = "", name = "Queijaria DalBello" }: { logo?: string; name?: string }) {
  const dalbello = /dal\s*bello/i.test(name);
  return <Link href="/" className="brand" aria-label={name + " — início"}>
    <Image src={logo || "/mark.svg"} width={43} height={43} alt="" />
    <span><strong>{dalbello ? "DalBello" : name}</strong>{dalbello && <small>QUEIJARIA JERSEY</small>}</span>
  </Link>;
}
