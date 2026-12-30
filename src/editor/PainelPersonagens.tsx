import { useState } from 'react';
import { usePersonagensStore } from './store-personagens';
import { useEditorStore } from './store-editor';
import type { PersonagemBiblioteca } from '../dados/personagens';

type Faccao = PersonagemBiblioteca['faccao'];

export function PainelPersonagens() {
  const { personagens, criar, editar, duplicar, excluir } = usePersonagensStore();
  const {
    mapa,
    tokenSelecionadoId,
    selecionarToken,
    colocarTokenNoMapa,
    moverToken,
    alternarOcultoToken,
    removerToken,
  } = useEditorStore();

  const [editandoId, setEditandoId] = useState<string | null>(null);
  const [nome, setNome] = useState('');
  const [faccao, setFaccao] = useState<Faccao>('aliado');
  const [imagem, setImagem] = useState<string | undefined>(undefined);
  const [notas, setNotas] = useState('');

  const limparForm = () => {
    setEditandoId(null);
    setNome('');
    setFaccao('aliado');
    setImagem(undefined);
    setNotas('');
  };

  const iniciarEdicaoPers = (p: PersonagemBiblioteca) => {
    setEditandoId(p.id);
    setNome(p.nome);
    setFaccao(p.faccao);
    setImagem(p.imagem);
    setNotas(p.notas);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!nome.trim()) return;
    if (editandoId) {
      await editar(editandoId, { nome: nome.trim(), faccao, imagem, notas });
    } else {
      await criar({
        nome: nome.trim(),
        faccao,
        imagem,
        resistencia: 5,
        ferimentos: 0,
        fadiga: 0,
        notas,
      });
    }
    limparForm();
  };

  const handlePng = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => setImagem(String(reader.result));
    reader.readAsDataURL(file);
  };

  const tokens = mapa?.tokens ?? [];
  const tokenSel = tokens.find((t) => t.id === tokenSelecionadoId) ?? null;

  return (
    <div className="painel-corpo">
      <form className="form-props" onSubmit={(e) => void handleSubmit(e)}>
        <strong>{editandoId ? 'Editar Personagem' : 'Novo Personagem'}</strong>
        <input
          className="campo campo-pequeno"
          placeholder="Nome (ex: Kaito, Oni...)"
          value={nome}
          onChange={(e) => setNome(e.target.value)}
          required
        />
        <div className="linha-campos">
          <select
            className="hud-select"
            value={faccao}
            onChange={(e) => setFaccao(e.target.value as Faccao)}
          >
            <option value="aliado">Aliado</option>
            <option value="inimigo">Inimigo</option>
            <option value="neutro">Neutro</option>
            <option value="chefe">Chefe</option>
          </select>
          <label className="btn-hud" style={{ textAlign: 'center', cursor: 'pointer' }}>
            {imagem ? 'PNG OK' : '+ PNG'}
            <input type="file" accept="image/png,image/webp,image/jpeg" hidden onChange={handlePng} />
          </label>
        </div>
        <div className="acoes-cartao">
          <button type="submit" className="btn">
            {editandoId ? 'Salvar' : 'Criar'}
          </button>
          {editandoId && (
            <button type="button" className="btn-hud" onClick={limparForm}>
              Cancelar
            </button>
          )}
        </div>
      </form>

      <div className="painel-secao">
        <strong>Biblioteca ({personagens.length})</strong>
        {personagens.length === 0 && (
          <p className="meta">Crie personagens acima (com ou sem PNG) para colocar no mapa.</p>
        )}
        {personagens.map((p) => (
          <div key={p.id} className="cartao-nota">
            <div className="painel-cabecalho">
              <span style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                {p.imagem && (
                  <img
                    src={p.imagem}
                    alt={p.nome}
                    style={{ width: 20, height: 20, objectFit: 'contain', borderRadius: 3 }}
                  />
                )}
                <strong>{p.nome}</strong>
              </span>
              <span className="meta">{p.faccao}</span>
            </div>
            <div className="acoes-cartao">
              <button className="btn-hud" onClick={() => colocarTokenNoMapa(p)}>
                + Colocar
              </button>
              <button className="btn-hud" onClick={() => iniciarEdicaoPers(p)}>
                Editar
              </button>
              <button className="btn-hud" onClick={() => void duplicar(p.id)}>
                Duplicar
              </button>
              <button
                className="btn-hud btn-perigo"
                onClick={() => {
                  if (window.confirm(`Excluir "${p.nome}" da biblioteca?`)) void excluir(p.id);
                }}
              >
                Excluir
              </button>
            </div>
          </div>
        ))}
      </div>

      <div className="painel-secao">
        <strong>Tokens no Mapa ({tokens.length})</strong>
        {tokenSel && (
          <div className="grade-acoes">
            <button className="btn-hud" onClick={() => moverToken(tokenSel.id, -1, 0)}>← X</button>
            <button className="btn-hud" onClick={() => moverToken(tokenSel.id, 1, 0)}>X →</button>
            <button className="btn-hud" onClick={() => moverToken(tokenSel.id, 0, -1)}>↑ Y</button>
            <button className="btn-hud" onClick={() => moverToken(tokenSel.id, 0, 1)}>Y ↓</button>
          </div>
        )}
        {tokens.map((t) => (
          <div
            key={t.id}
            className="cartao-nota"
            style={{ borderColor: t.id === tokenSelecionadoId ? 'var(--dourado)' : undefined }}
          >
            <div className="painel-cabecalho">
              <button
                className="btn-hud"
                style={{ flex: 1, textAlign: 'left' }}
                onClick={() => selecionarToken(t.id)}
              >
                {t.nome} ({t.x}, {t.y}) {t.oculto ? '[Oculto]' : ''}
              </button>
            </div>
            <div className="acoes-cartao">
              <button className="btn-hud" onClick={() => alternarOcultoToken(t.id)}>
                {t.oculto ? 'Mostrar' : 'Esconder'}
              </button>
              <button className="btn-hud btn-perigo" onClick={() => removerToken(t.id)}>
                Tirar
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
