import { useState } from 'react';
import { AbaVisaoJogadores } from './AbaVisaoJogadores';
import { AbaSwade } from './AbaSwade';
import { AbaGatilhosExtra } from './AbaGatilhosExtra';

type AbaSessao = 'visao' | 'swade' | 'gatilhos';

interface PropsPainelSessao {
  onTrocarMapaComGrupo: (arquivoDestino: string) => void;
}

export function PainelSessao({ onTrocarMapaComGrupo }: PropsPainelSessao) {
  const [recolhido, setRecolhido] = useState(
    () => typeof window !== 'undefined' && window.innerWidth < 768,
  );
  const [aba, setAba] = useState<AbaSessao>('visao');

  if (recolhido) {
    return (
      <aside className="painel-lateral direito recolhido">
        <button className="btn-hud" onClick={() => setRecolhido(false)} title="Abrir sessão">
          «
        </button>
      </aside>
    );
  }

  return (
    <aside className="painel-lateral direito">
      <div className="painel-cabecalho">
        <strong>Sessão (Mestre)</strong>
        <button className="btn-hud" onClick={() => setRecolhido(true)} title="Recolher">
          »
        </button>
      </div>

      <div className="abas-pequenas">
        <button className={`aba-btn ${aba === 'visao' ? 'ativa' : ''}`} onClick={() => setAba('visao')}>
          Visão TV
        </button>
        <button className={`aba-btn ${aba === 'swade' ? 'ativa' : ''}`} onClick={() => setAba('swade')}>
          SWADE
        </button>
        <button
          className={`aba-btn ${aba === 'gatilhos' ? 'ativa' : ''}`}
          onClick={() => setAba('gatilhos')}
        >
          Gatilhos
        </button>
      </div>

      {aba === 'visao' && <AbaVisaoJogadores />}
      {aba === 'swade' && <AbaSwade />}
      {aba === 'gatilhos' && <AbaGatilhosExtra onTrocarMapaComGrupo={onTrocarMapaComGrupo} />}
    </aside>
  );
}
