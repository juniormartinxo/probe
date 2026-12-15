import { Fragment } from "react";

// Não deixa uma palavra com hífen ("e-mail") quebrar no meio da linha. Só muda a exibição; as longas
// demais, como um endereço, continuam podendo quebrar.
export function KeepWords({ text }: { text: string }) {
  return text
    .split(/(\S*\p{L}-\p{L}\S*)/u)
    .map((part, index) =>
      index % 2 === 1 && part.length <= 24 ? (
        <span key={index} className="whitespace-nowrap">
          {part}
        </span>
      ) : (
        <Fragment key={index}>{part}</Fragment>
      ),
    );
}
