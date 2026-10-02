interface AwaitingStoreSelectionProps {
  realCity: string
}

/**
 * Estado explícito para quando a cidade escolhida tem lojas em mais de uma
 * tabela de desconto (hoje, só Maringá) e nenhuma loja específica foi
 * escolhida ainda — misturar tabelas com descontos diferentes (ex.: Flex 5%
 * com Prime 20%) num número só seria enganoso, então não mostra nada até o
 * usuário escolher a loja.
 */
export function AwaitingStoreSelection({ realCity }: AwaitingStoreSelectionProps) {
  return (
    <div className="rounded-lg border border-slate-200 bg-white p-8 text-center">
      <p className="text-sm font-medium text-slate-700">{realCity} tem lojas em mais de uma tabela de desconto.</p>
      <p className="mt-1 text-xs text-slate-500">
        Escolha uma loja no filtro "Loja" acima para ver os dados dela — misturar tabelas diferentes numa
        média só seria enganoso.
      </p>
    </div>
  )
}
