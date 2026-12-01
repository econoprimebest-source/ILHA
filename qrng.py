#!/usr/bin/env python3
"""
QRNG da Ilha Aurora (qrng.py)
==============================

Gera bits aleatorios reais a partir de superposicao quantica em simulador
local (Qiskit AerSimulator). Fase 1 — sem dependencia de IBM Cloud, custo 0.

Uso:
    python qrng.py <bits>

Saida: JSON no stdout (contrato documentado em CONTEXTO-QUANTUM.md, secao 6).
Erros vao para stderr com codigo de saida != 0.
"""

import json
import sys
from datetime import datetime, timezone

try:
    from qiskit import QuantumCircuit, transpile
    from qiskit_aer import AerSimulator
except ImportError as exc:
    print(json.dumps({"erro": "dependencia ausente: %s" % exc}), file=sys.stderr)
    sys.exit(1)

BITS_MIN = 1
BITS_MAX = 1000000


def valor_uniforme(precisao=53):
    """
    Gera um valor uniforme em [0, 1) a partir de bits quânticos reais.

    Interpretado como fracao binaria de 'precisao' bits em superposicao.
    Uniformidade e obrigatoria: a tabela de eventos da Ilha (CONTEXTO-QUANTUM.md,
    secao 6) exige faixas 0.05/0.15/0.23/0.38 sobre uma distribuicao uniforme.
    Usar uns/bits concentra o valor em torno de 0.5 e torna a Pantera
    inalcanavel (correcao aprovada por Rafael em 2026-12-01).
    """
    qc = QuantumCircuit(precisao, precisao)
    qc.h(range(precisao))
    qc.measure(range(precisao), range(precisao))

    # Circuito 100% Clifford (H + measure): metodo 'stabilizer' e o correto.
    # Nao usa transpile(): o backend padrao impoe coupling map de 30 qubits.
    backend_stabilizer = AerSimulator(method="stabilizer")
    contagem = backend_stabilizer.run(qc, shots=1).result().get_counts()
    bitstring = next(iter(contagem)).replace(" ", "")

    valor = 0.0
    for indice, bit in enumerate(bitstring[:precisao]):
        if bit == "1":
            valor += 2.0 ** -(indice + 1)
    return valor


def gerar_bits(bits):
    """
    Dois circuitos por chamada:
    1. Estatistica: 1 qubit em superposicao, 'bits' shots -> zeros/uns (50/50).
    2. Valor quântico: 53 qubits em superposicao, 1 shot -> fracao binária uniforme.
    """
    backend = AerSimulator()

    # Circuito 1 — estatistica da distribuicao
    qc = QuantumCircuit(1, 1)
    qc.h(0)          # superposicao equilibrada
    qc.measure(0, 0)  # colapso -> 0 ou 1 com 50/50

    qc_transpilado = transpile(qc, backend)
    contagem = backend.run(qc_transpilado, shots=bits).result().get_counts()

    zeros = int(contagem.get("0", 0))
    uns = int(contagem.get("1", 0))
    gerados = zeros + uns

    # Circuito 2 — valor uniforme em [0, 1) para selecao de eventos
    valor = round(valor_uniforme(), 6)

    return {
        "timestamp": datetime.now(timezone.utc).isoformat(),
        "fonte": "qiskit-aer-local",
        "bits_gerados": gerados,
        "valor_quantico": valor,
        "zeros": zeros,
        "uns": uns,
    }


def main():
    if len(sys.argv) < 2:
        print("Uso: python qrng.py <bits>", file=sys.stderr)
        return 2

    try:
        bits = int(sys.argv[1])
    except ValueError:
        print("Erro: <bits> deve ser um inteiro.", file=sys.stderr)
        return 2

    if bits < BITS_MIN or bits > BITS_MAX:
        print("Erro: <bits> deve estar entre %d e %d." % (BITS_MIN, BITS_MAX), file=sys.stderr)
        return 2

    print(json.dumps(gerar_bits(bits), ensure_ascii=False))
    return 0


if __name__ == "__main__":
    sys.exit(main())
