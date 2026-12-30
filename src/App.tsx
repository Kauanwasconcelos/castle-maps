import { useEffect, useMemo } from 'react';
import { useAppStore } from './dados/store';
import { Cena25D } from './cena/Cena25D';
import { TelaInicial } from './ui/TelaInicial';
import { JanelaJogadores } from './sessao/JanelaJogadores';

export function App() {
  const ehJanelaTv = useMemo(
    () => new URLSearchParams(window.location.search).get('tv') === '1',
    [],
  );
  const mapaUrlParam = useMemo(
    () => new URLSearchParams(window.location.search).get('mapa'),
    [],
  );

  const { mapas, mapaAtivoArquivo, carregarMapas, selecionarMapa } = useAppStore();

  useEffect(() => {
    if (!mapaUrlParam || mapaAtivoArquivo || mapas.length === 0) return;
    const alvo = mapas.find(
      (m) => m.mapa.id === mapaUrlParam || m.arquivo === `${mapaUrlParam}.json`,
    );
    if (alvo) selecionarMapa(alvo.arquivo);
  }, [mapaUrlParam, mapaAtivoArquivo, mapas, selecionarMapa]);

  useEffect(() => {
    if (ehJanelaTv) return;
    void carregarMapas();
    const ev = new EventSource('/api/eventos');
    ev.onmessage = (e) => {
      try {
        const d = JSON.parse(e.data) as { canal?: string };
        if (d.canal === 'mapas') void carregarMapas();
      } catch {
        // Ignora
      }
    };
    return () => ev.close();
  }, [carregarMapas, ehJanelaTv]);

  if (ehJanelaTv) {
    return <JanelaJogadores />;
  }

  const itemAtivo = mapas.find((m) => m.arquivo === mapaAtivoArquivo) ?? null;

  if (itemAtivo) {
    return (
      <Cena25D
        arquivo={itemAtivo.arquivo}
        mapaInicial={itemAtivo.mapa}
        onVoltar={() => selecionarMapa(null)}
      />
    );
  }

  return <TelaInicial />;
}
