import { useState, useEffect, useCallback } from 'react';
import {
  ShieldAlert, Activity, Users, Coins,
  RefreshCw, AlertCircle, Loader2, ChevronLeft, ChevronRight, FileText,
} from 'lucide-react';
import api, { getApiError } from '../services/api';

interface LogEntry {
  id: number;
  tabelaNome: string;
  operacao: 'INSERT' | 'UPDATE' | 'DELETE';
  idRegistroAfetado: number;
  usuarioExecutorId: number | null;
  emailExecutor: string | null;
  usuarioProprietarioId: number | null;
  emailProprietario: string | null;
  dadosAnteriores: Record<string, unknown> | null;
  dadosNovos: Record<string, unknown> | null;
  dataHora: string;
}

interface PageResponse {
  content: LogEntry[];
  totalElements: number;
  totalPages: number;
  number: number;
  size: number;
}

type TabKey = 'atividade' | 'conta' | 'economia';
type Operacao = 'TODAS' | 'INSERT' | 'UPDATE' | 'DELETE';

const TABS: { key: TabKey; label: string; icon: typeof Activity; color: string; endpoint: string }[] = [
  { key: 'atividade', label: 'Atividades', icon: Activity, color: 'text-game-cyan',   endpoint: '/api/admin/logs/atividade' },
  { key: 'conta',     label: 'Contas',     icon: Users,    color: 'text-brand-500',   endpoint: '/api/admin/logs/conta'     },
  { key: 'economia',  label: 'Economia',   icon: Coins,    color: 'text-game-yellow', endpoint: '/api/admin/logs/economia'  },
];

const OP_COLOR: Record<string, string> = {
  INSERT: 'bg-game-green/10 text-game-green border-green-500/20',
  UPDATE: 'bg-amber-500/10 text-amber-400 border-amber-500/20',
  DELETE: 'bg-red-500/10 text-red-400 border-red-500/20',
};

const OP_DOT: Record<string, string> = {
  INSERT: 'bg-game-green',
  UPDATE: 'bg-amber-400',
  DELETE: 'bg-red-400',
};

function OperacaoBadge({ op }: { op: string }) {
  return (
    <span className={`inline-flex items-center gap-1 text-[9px] font-black tracking-widest uppercase px-2 py-0.5 rounded border ${OP_COLOR[op] ?? 'bg-slate-500/10 text-slate-400 border-slate-500/20'}`}>
      <span className={`w-1.5 h-1.5 rounded-full ${OP_DOT[op] ?? 'bg-slate-400'}`} />
      {op}
    </span>
  );
}

function JsonBlock({ data, label }: { data: Record<string, unknown> | null; label: string }) {
  if (!data) {
    return (
      <div>
        <p className="text-[9px] font-black tracking-widest uppercase text-slate-500 mb-1.5">{label}</p>
        <p className="text-slate-600 text-xs italic px-1">Sem dados</p>
      </div>
    );
  }
  return (
    <div>
      <p className="text-[9px] font-black tracking-widest uppercase text-slate-500 mb-1.5">{label}</p>
      <pre className="text-[11px] text-slate-200 bg-navy-950 border border-navy-600 rounded-lg p-3 overflow-x-auto leading-relaxed whitespace-pre-wrap break-words">
        {JSON.stringify(data, null, 2)}
      </pre>
    </div>
  );
}

function MetaRow({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-0.5">
      <span className="text-[9px] font-black tracking-widest uppercase text-slate-500">{label}</span>
      <span className="text-white text-xs font-bold">{value}</span>
    </div>
  );
}

function DetalhePanel({ entry }: { entry: LogEntry }) {
  return (
    <div className="space-y-5">
      {/* Cabeçalho do detalhe */}
      <div className="flex items-start gap-3">
        <div className={`mt-0.5 w-8 h-8 rounded-lg flex items-center justify-center shrink-0 border ${
          entry.operacao === 'INSERT' ? 'bg-game-green/10 border-green-500/20'
          : entry.operacao === 'UPDATE' ? 'bg-amber-500/10 border-amber-500/20'
          : 'bg-red-500/10 border-red-500/20'
        }`}>
          <FileText size={14} className={
            entry.operacao === 'INSERT' ? 'text-game-green'
            : entry.operacao === 'UPDATE' ? 'text-amber-400'
            : 'text-red-400'
          } />
        </div>
        <div>
          <p className="text-white font-black text-sm">Log #{entry.id}</p>
          <p className="text-slate-500 text-[10px] font-mono mt-0.5">{entry.tabelaNome}</p>
        </div>
        <div className="ml-auto"><OperacaoBadge op={entry.operacao} /></div>
      </div>

      {/* Metadados */}
      <div className="bg-navy-900/60 rounded-xl border border-navy-600 p-4 grid grid-cols-2 gap-4 gap-y-4">
        <MetaRow label="ID do registro" value={entry.idRegistroAfetado} />
        <MetaRow label="Operação" value={<OperacaoBadge op={entry.operacao} />} />
        <MetaRow label="Executor (ID)" value={entry.usuarioExecutorId ?? <span className="text-slate-500 italic">Sistema</span>} />
        <MetaRow label="Executor (email)" value={entry.emailExecutor ?? <span className="text-slate-500 italic">—</span>} />
        <MetaRow label="Proprietário (ID)" value={entry.usuarioProprietarioId ?? <span className="text-slate-500 italic">—</span>} />
        <MetaRow label="Proprietário (email)" value={entry.emailProprietario ?? <span className="text-slate-500 italic">—</span>} />
        <MetaRow label="Tabela" value={<span className="font-mono">{entry.tabelaNome}</span>} />
        <MetaRow label="Data/Hora" value={new Date(entry.dataHora).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'medium' })} />
      </div>

      {/* Dados anteriores */}
      <JsonBlock data={entry.dadosAnteriores} label="Dados anteriores (antes da operação)" />

      {/* Dados novos */}
      <JsonBlock data={entry.dadosNovos} label="Dados novos (após a operação)" />
    </div>
  );
}

export default function AdminLogs() {
  const [activeTab, setActiveTab] = useState<TabKey>('atividade');
  const [pagina, setPagina] = useState(0);
  const [filtroOp, setFiltroOp] = useState<Operacao>('TODAS');
  const [pageData, setPageData] = useState<PageResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [erro, setErro] = useState<string | null>(null);
  const [selected, setSelected] = useState<LogEntry | null>(null);

  const tab = TABS.find((t) => t.key === activeTab)!;

  const fetchLogs = useCallback(async () => {
    setLoading(true);
    setErro(null);
    try {
      const params: Record<string, unknown> = { pagina, tamanho: 50 };
      if (filtroOp !== 'TODAS') params.operacao = filtroOp;
      const { data } = await api.get(tab.endpoint, { params });
      let result: PageResponse;
      if (data?.content !== undefined) {
        result = data as PageResponse;
      } else if (Array.isArray(data)) {
        result = { content: data, totalElements: data.length, totalPages: 1, number: 0, size: data.length };
      } else {
        result = { content: [], totalElements: 0, totalPages: 0, number: 0, size: 50 };
      }
      setPageData(result);
      if (result.content.length > 0) setSelected(result.content[0]);
    } catch (err) {
      setErro(getApiError(err));
      setPageData(null);
    } finally {
      setLoading(false);
    }
  }, [activeTab, pagina, filtroOp]);

  useEffect(() => { fetchLogs(); }, [fetchLogs]);

  const handleTabChange = (key: TabKey) => {
    setActiveTab(key);
    setPagina(0);
    setFiltroOp('TODAS');
    setSelected(null);
  };

  return (
    <div className="max-w-7xl space-y-5">

      {/* Header */}
      <div className="flex items-center gap-4">
        <div className="w-11 h-11 rounded-xl bg-red-500/15 border border-red-500/30 flex items-center justify-center shrink-0">
          <ShieldAlert size={20} className="text-red-400" />
        </div>
        <div>
          <h1 className="text-2xl font-black tracking-widest uppercase text-white">Admin · Logs</h1>
          <p className="text-slate-500 text-xs tracking-widest uppercase mt-0.5">Auditoria completa de operações</p>
        </div>
        <button
          onClick={fetchLogs}
          disabled={loading}
          className="ml-auto flex items-center gap-2 px-3 py-2 rounded-xl border border-navy-600 bg-navy-800 hover:border-navy-500 text-slate-400 hover:text-white transition-all text-xs font-bold uppercase tracking-widest"
        >
          <RefreshCw size={13} className={loading ? 'animate-spin' : ''} />
          Atualizar
        </button>
      </div>

      {/* Tabs */}
      <div className="flex gap-2 flex-wrap">
        {TABS.map(({ key, label, icon: Icon, color }) => (
          <button
            key={key}
            onClick={() => handleTabChange(key)}
            className={`flex items-center gap-2 px-4 py-2.5 rounded-xl border text-xs font-black uppercase tracking-widest transition-all ${
              activeTab === key
                ? 'border-brand-500/40 bg-brand-500/10 text-white'
                : 'border-navy-600 bg-navy-800 text-slate-500 hover:text-white hover:border-navy-500'
            }`}
          >
            <Icon size={13} className={activeTab === key ? 'text-brand-500' : color} />
            {label}
          </button>
        ))}
      </div>

      {/* Filtros */}
      <div className="flex items-center gap-3 flex-wrap">
        <span className="text-slate-500 text-[10px] font-black tracking-widest uppercase">Operação:</span>
        {(['TODAS', 'INSERT', 'UPDATE', 'DELETE'] as Operacao[]).map((op) => (
          <button
            key={op}
            onClick={() => { setFiltroOp(op); setPagina(0); }}
            className={`text-[9px] font-black tracking-widest uppercase px-2.5 py-1 rounded border transition-all ${
              filtroOp === op
                ? op === 'TODAS' ? 'bg-white/10 border-white/20 text-white' : `${OP_COLOR[op]}`
                : 'border-navy-600 text-slate-600 hover:text-slate-400 hover:border-navy-500'
            }`}
          >
            {op}
          </button>
        ))}
        {pageData && (
          <span className="ml-auto text-slate-500 text-xs tabular-nums">
            {pageData.totalElements.toLocaleString('pt-BR')} registros
          </span>
        )}
      </div>

      {/* Erro */}
      {erro && (
        <div className="flex items-center gap-3 bg-red-500/10 border border-red-500/20 rounded-xl p-4 text-red-400">
          <AlertCircle size={18} />
          <p className="text-sm">{erro}</p>
        </div>
      )}

      {/* Layout mestre-detalhe */}
      {loading ? (
        <div className="flex items-center justify-center py-20">
          <Loader2 size={32} className="text-brand-500 animate-spin" />
        </div>
      ) : !pageData || pageData.content.length === 0 ? (
        <div className="text-center py-16">
          <ShieldAlert size={32} className="mx-auto mb-3 text-navy-600" />
          <p className="text-slate-500 text-sm font-black tracking-widest uppercase">
            {erro ? 'Endpoint não disponível' : 'Nenhum registro encontrado'}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-[340px_1fr] gap-4 items-start">

          {/* Lista de logs */}
          <div className="bg-navy-800 border border-navy-600 rounded-xl overflow-hidden">
            <div className="max-h-[72vh] overflow-y-auto divide-y divide-navy-700/50">
              {pageData.content.map((entry) => (
                <button
                  key={entry.id}
                  onClick={() => setSelected(entry)}
                  className={`w-full text-left px-4 py-3 transition-colors ${
                    selected?.id === entry.id
                      ? 'bg-brand-500/10 border-l-2 border-l-brand-500'
                      : 'hover:bg-navy-700/40 border-l-2 border-l-transparent'
                  }`}
                >
                  <div className="flex items-center justify-between mb-1">
                    <OperacaoBadge op={entry.operacao} />
                    <span className="text-slate-600 text-[10px] tabular-nums">#{entry.id}</span>
                  </div>
                  <p className="text-white text-xs font-bold font-mono truncate">{entry.tabelaNome}</p>
                  {entry.emailExecutor && (
                    <p className="text-slate-500 text-[10px] truncate">{entry.emailExecutor}</p>
                  )}
                  <div className="flex items-center justify-between mt-1">
                    <span className="text-slate-500 text-[10px]">Reg. {entry.idRegistroAfetado}</span>
                    <span className="text-slate-600 text-[10px]">
                      {new Date(entry.dataHora).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' })}
                    </span>
                  </div>
                </button>
              ))}
            </div>

            {/* Paginação */}
            {pageData.totalPages > 1 && (
              <div className="flex items-center justify-between px-4 py-3 border-t border-navy-600 bg-navy-900/40">
                <button
                  onClick={() => setPagina((p) => Math.max(0, p - 1))}
                  disabled={pagina === 0}
                  className="flex items-center gap-1 text-slate-400 hover:text-white disabled:opacity-30 text-xs font-bold uppercase tracking-widest transition-colors"
                >
                  <ChevronLeft size={12} /> Ant.
                </button>
                <span className="text-slate-500 text-[10px] font-bold tabular-nums">
                  {pagina + 1} / {pageData.totalPages}
                </span>
                <button
                  onClick={() => setPagina((p) => Math.min(pageData.totalPages - 1, p + 1))}
                  disabled={pagina >= pageData.totalPages - 1}
                  className="flex items-center gap-1 text-slate-400 hover:text-white disabled:opacity-30 text-xs font-bold uppercase tracking-widest transition-colors"
                >
                  Próx. <ChevronRight size={12} />
                </button>
              </div>
            )}
          </div>

          {/* Painel de detalhe completo */}
          <div className="bg-navy-800 border border-navy-600 rounded-xl p-5 max-h-[72vh] overflow-y-auto">
            {selected ? (
              <DetalhePanel entry={selected} />
            ) : (
              <div className="flex items-center justify-center h-40 text-slate-600 text-sm">
                Selecione um registro
              </div>
            )}
          </div>

        </div>
      )}

    </div>
  );
}
