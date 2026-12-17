import React from "react";
import { formatarMoedaInput, parseMoeda } from "@/lib/formatoMoeda";

export default function InputMoeda({ valor, onChange, className = "", placeholder = "R$ 0,00", ...resto }) {
  const vazio = valor === null || valor === undefined || valor === "";

  const aoDigitar = (e) => {
    const digitos = e.target.value.replace(/\D/g, "").slice(0, 13);
    onChange(digitos ? Number(digitos) / 100 : null);
  };

  const aoPressionar = (e) => {
    if ((e.key === "Backspace" || e.key === "Delete") && (vazio || Number(valor) === 0)) {
      e.preventDefault();
      onChange(null);
    }
  };

  const aoColar = (e) => {
    const n = parseMoeda(e.clipboardData.getData("text"));
    if (n !== null) {
      e.preventDefault();
      onChange(n);
    }
  };

  return (
    <input
      type="text"
      inputMode="numeric"
      autoComplete="off"
      value={formatarMoedaInput(valor)}
      onChange={aoDigitar}
      onKeyDown={aoPressionar}
      onPaste={aoColar}
      placeholder={placeholder}
      className={className}
      {...resto}
    />
  );
}