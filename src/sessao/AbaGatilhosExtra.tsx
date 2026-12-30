import { useRef, useState } from 'react';
import { useAppStore } from '../dados/store';
import { useEditorStore } from '../editor/store-editor';
import { destruirObjetoPorId } from '../editor/destruicao-utils';
import {
  useSessaoStore,
  type AcaoGatilho,
  type GatilhoInterativo,
  type TipoGatilho,
} from './store-sessao';
import { exportarCampanhaZip, exportarMapaZip, importarZipMapas } from './exportar-zip';
import type { MapaCompacto } from '../dados/schema-mapa';

interface PropsExtra {
  onTrocarMapaComGrupo: (arquivoDestino: string) => void;
}

export function AbaGatilhosExtra({ onTrocarMapaComGrupo }: PropsExtra) {
  const { mapas, carregarMapas } = useAppStore();
  const { mapa, aplicarMutacao } = useEditorStore();
  const { gatilhos, adicionarGatilho, removerGatilho } = useSessaoStore();

  const [nomeG, setNomeG] = useState('');
  const [tipoG, setTipoG] = useState<TipoGatilho>('alavanca');
  const [acaoG, setAcaoG] = useState<AcaoGatilho>('revelar-area');
  const [alvoG, setAlvoG] = useState('0');
  const [destinoMapa, setDestinoMapa] = useState('');
  const [msgZip, setMsgZip] = useState('');

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [audioNome, setAudioNome] = useState('');
  const [tocando, setTocando] = useState(false);

  if (!mapa) return null;

  const gatilhosMapa = gatilhos.filter((g) => g.mapaId === mapa.id);

  const acionarGatilho = (g: GatilhoInterativo) => {
    if (g.acao === 'revelar-area') {
      const idx = Number(g.alvoId) || 0;
      aplicarMutacao((m) => {
        if (m.neblina[idx]) m.neblina[idx].revelada = true;
        return m;
      });
    } else if (g.acao === 'destruir-objeto') {
      aplicarMutacao((m) => destruirObjetoPorId(m, g.alvoId, true));
    } else if (g.acao === 'revelar-token') {
      aplicarMutacao((m) => {
        const tok = m.tokens.find((t) => t.id === g.alvoId || t.nome === g.alvoId);
        if (tok) tok.oculto = false;
        return m;
      });
    } else if (g.acao === 'mudar-luz') {
      const luz = (['lua', 'sol', 'crepusculo', 'eclipse', 'subterraneo'].includes(g.alvoId)
        ? g.alvoId
        : 'eclipse') as MapaCompacto['ambiente']['luz'];
      aplicarMutacao((m) => ({ ...m, ambiente: { ...m.ambiente, luz } }));
    } else if (g.acao === 'tocar-alerta') {
      const ctx = new AudioContext();
      const osc = ctx.createOscillator();
      osc.type = 'triangle';
      osc.frequency.value = 220;
      osc.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.25);
    }
  };

  return (
    <div className="painel-corpo">
      <div className="form-props">
        <strong>Sistemas & Gatilhos</strong>
        <input
          className="campo campo-pequeno"
          placeholder="Nome (ex: Alavanca da Cripta)"
          value={nomeG}
          onChange={(e) => setNomeG(e.target.value)}
        />
        <div className="linha-campos">
          <select
            className="hud-select"
            value={tipoG}
            onChange={(e) => setTipoG(e.target.value as TipoGatilho)}
          >
            <option value="porta">Porta</option>
            <option value="portao">Portão</option>
            <option value="ponte">Ponte</option>
            <option value="alavanca">Alavanca</option>
            <option value="armadilha">Armadilha</option>
            <option value="passagem">Passagem</option>
            <option value="luz">Luz</option>
          </select>
          <select
            className="hud-select"
            value={acaoG}
            onChange={(e) => setAcaoG(e.target.value as AcaoGatilho)}
          >
            <option value="revelar-area">Revelar Sala</option>
            <option value="destruir-objeto">Destruir Objeto</option>
            <option value="revelar-token">Revelar Token</option>
            <option value="mudar-luz">Mudar Luz</option>
            <option value="tocar-alerta">Tocar Som</option>
          </select>
        </div>
        <input
          className="campo campo-pequeno"
          placeholder="Alvo (índice sala, ID objeto, nome token ou luz)"
          value={alvoG}
          onChange={(e) => setAlvoG(e.target.value)}
        />
        <button
          className="btn-hud"
          onClick={() => {
            if (!nomeG.trim()) return;
            void adicionarGatilho({
              mapaId: mapa.id,
              nome: nomeG.trim(),
              tipo: tipoG,
              acao: acaoG,
              alvoId: alvoG.trim(),
            });
            setNomeG('');
          }}
        >
          + Criar Gatilho
        </button>

        {gatilhosMapa.map((g) => (
          <div key={g.id} className="cartao-nota">
            <div className="painel-cabecalho">
              <span>
                [{g.tipo}] {g.nome}
              </span>
              <button className="btn-x" onClick={() => void removerGatilho(g.id)}>
                ×
              </button>
            </div>
            <button className="btn" onClick={() => acionarGatilho(g)}>
              Acionar ({g.acao})
            </button>
          </div>
        ))}
      </div>

      <div className="painel-secao">
        <strong>Trocar Mapa (com Grupo)</strong>
        <select
          className="hud-select"
          value={destinoMapa}
          onChange={(e) => setDestinoMapa(e.target.value)}
        >
          <option value="">Escolher destino...</option>
          {mapas.map((m) => (
            <option key={m.arquivo} value={m.arquivo}>
              {m.mapa.nome}
            </option>
          ))}
        </select>
        <button
          className="btn-hud"
          disabled={!destinoMapa}
          onClick={() => onTrocarMapaComGrupo(destinoMapa)}
        >
          Viajar com Grupo
        </button>
      </div>

      <div className="painel-secao">
        <strong>Som Ambiente Local</strong>
        <label className="btn-hud" style={{ textAlign: 'center', cursor: 'pointer' }}>
          {audioNome || '+ Escolher Áudio'}
          <input
            type="file"
            accept="audio/*"
            hidden
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (!file) return;
              if (audioRef.current) audioRef.current.pause();
              const audio = new Audio(URL.createObjectURL(file));
              audio.loop = true;
              audioRef.current = audio;
              setAudioNome(file.name);
              void audio.play();
              setTocando(true);
            }}
          />
        </label>
        {audioRef.current && (
          <button
            className="btn-hud"
            onClick={() => {
              if (!audioRef.current) return;
              if (tocando) audioRef.current.pause();
              else void audioRef.current.play();
              setTocando(!tocando);
            }}
          >
            {tocando ? 'Pausar Som' : 'Tocar Som'}
          </button>
        )}
      </div>

      <div className="painel-secao">
        <strong>Exportar / Importar (ZIP)</strong>
        <div className="grade-acoes">
          <button className="btn-hud" onClick={() => void exportarMapaZip(mapa)}>
            Exportar Mapa
          </button>
          <button className="btn-hud" onClick={() => void exportarCampanhaZip(mapas)}>
            Campanha ZIP
          </button>
        </div>
        <label className="btn-hud" style={{ textAlign: 'center', cursor: 'pointer' }}>
          Importar ZIP
          <input
            type="file"
            accept=".zip"
            hidden
            onChange={async (e) => {
              const file = e.target.files?.[0];
              if (!file) return;
              const qtd = await importarZipMapas(file);
              setMsgZip(`${qtd} mapa(s) importado(s).`);
              await carregarMapas();
            }}
          />
        </label>
        {msgZip && <span className="meta">{msgZip}</span>}
      </div>
    </div>
  );
}
