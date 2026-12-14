import Image from "next/image";

const photos = [
  { file: "espaco-balcao.webp", label: "Balcão da queijaria", alt: "Interior ilustrativo de uma queijaria com balcão de madeira e vitrine de queijos", primary: true },
  { file: "espaco-entrada.webp", label: "Entrada", alt: "Fachada ilustrativa com porta verde, telhas de barro e plantas" },
  { file: "espaco-mesa.webp", label: "Mesa junto à janela", alt: "Mesa de madeira com queijos e luz natural junto a uma janela" },
];

export function ShopSpace() {
  return <section className="shell section shop-space" id="espaco" aria-labelledby="shop-space-title">
    <div className="section-heading">
      <h2 id="shop-space-title">Conheça o espaço</h2>
      <p className="muted">Imagens ilustrativas</p>
    </div>
    <div className="shop-space-gallery">
      {photos.map(({ file, label, alt, primary }) => <figure className={primary ? "shop-space-primary" : undefined} key={file}>
        <div className="shop-space-photo">
          <Image src={"/images/" + file} alt={alt} fill sizes={primary ? "(max-width: 760px) 100vw, 60vw" : "(max-width: 760px) 50vw, 37vw"} />
        </div>
        <figcaption>{label}</figcaption>
      </figure>)}
    </div>
  </section>;
}
