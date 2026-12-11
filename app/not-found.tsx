import Link from "next/link";

export default function NotFound() {
  return <section id="conteudo" className="shell section stack"><h1>Página não encontrada</h1>
    <p>Confira o endereço ou volte para a página inicial.</p><Link className="button" href="/">Voltar ao início</Link></section>;
}
