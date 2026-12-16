import { useCallback, useEffect, useState } from 'react';
import { baixarArquivo, privado, query } from '../services/painelService';
import ConversasPage from './ConversasPage';

const STATUS = { pendente:'Pendente', confirmado:'Confirmado', recusado:'Recusado', cancelado:'Cancelado', concluido:'Concluído' };
const NAV = [['resumo','▦','Dashboard'], ['agendamentos','≡','Agendamentos'], ['agenda','▣','Agenda'], ['conversas','✉','Conversas']];
const dataBR = d => d ? new Date(d.slice(0,10)+'T12:00:00').toLocaleDateString('pt-BR') : '—';
const hora = h => h?.slice(0,5) || '—';
const dataISO = d => [d.getFullYear(), String(d.getMonth()+1).padStart(2,'0'), String(d.getDate()).padStart(2,'0')].join('-');
const iniciais = n => n?.trim().split(/\s+/).slice(0,2).map(p => p[0]).join('').toUpperCase() || '?';

function useCarregar(request, caminho, dependencia = 0) {
  const [dados,setDados] = useState(null);
  const [erro,setErro] = useState('');
  const [carregando,setCarregando] = useState(true);
  const [versao,setVersao] = useState(0);
  useEffect(() => {
    if (!caminho) return;
    let ativo = true;
    setCarregando(true); setErro(''); setDados(null);
    request(caminho).then(d => { if (ativo) setDados(d); }).catch(e => { if (ativo) setErro(e.message); })
      .finally(() => { if (ativo) setCarregando(false); });
    return () => { ativo = false; };
  // caminho contém todos os parâmetros; deps permite invalidar após mutações.
  }, [request,caminho,versao,dependencia]);
  return { dados, erro, carregando, recarregar: () => setVersao(v => v+1) };
}

function Estado({ carregando, erro, tentar, vazio, children }) {
  if (carregando) return <div className="ng-empty" role="status">Carregando…</div>;
  if (erro) return <div className="ng-error" role="alert">{erro} {tentar && <button className="ng-link" onClick={tentar}>Tentar novamente</button>}</div>;
  if (vazio) return <div className="ng-empty">{vazio}</div>;
  return children;
}

function Tag({ status }) { return <span className={'ng-status '+status}>{STATUS[status] || status}</span>; }
function Cliente({ nome, id }) { return <div className="ng-client"><span className="ng-avatar">{iniciais(nome)}</span><span><strong>{nome}</strong><small>#{id}</small></span></div>; }
function Tabela({ itens, abrir }) {
  if (!itens?.length) return <div className="ng-empty">Nenhum agendamento encontrado.</div>;
  return <div className="ng-table-scroll"><table className="ng-table"><thead><tr><th>Cliente</th><th>Preferência</th><th>Status</th><th><span className="ng-sr">Ações</span></th></tr></thead>
    <tbody>{itens.map(a => <tr key={a.id}><td><Cliente nome={a.cliente} id={a.id}/></td><td>{dataBR(a.data)}<small>{hora(a.horario)}</small></td><td><Tag status={a.status}/></td>
      <td><button className="ng-outline" onClick={() => abrir(a.id)}>Abrir →</button></td></tr>)}</tbody></table></div>;
}

function Resumo({ request, navegar, abrir, revisao }) {
  const { dados, erro, carregando, recarregar } = useCarregar(request,'/painel/resumo',revisao);
  return <Estado carregando={carregando} erro={erro} tentar={recarregar}>
    {dados && <>
      <div className="ng-kpis">{[
        ['Pedidos no mês',dados.pedidos_mes,'Solicitações recebidas'],
        ['Em aberto',dados.pendentes,'Aguardando análise'],
        ['Confirmados',dados.confirmados_mes,'Sessões neste mês'],
        ['Agenda de hoje',dados.hoje,'Sessões confirmadas'],
      ].map(([label,n,caption],i)=><article className={'ng-card ng-kpi kpi-'+i} key={label}><span>{label}</span><strong>{n}</strong><small>{caption}</small></article>)}</div>
      <div className="ng-overview-grid">
        <article className="ng-card ng-chart-card"><header className="ng-section-heading"><h2>Pedidos por semana</h2><span className="ng-muted ng-small">Últimas 8 semanas</span></header>
          <div className="ng-chart" role="img" aria-label={'Pedidos por semana: '+dados.semanas.map(s=>dataBR(s.data)+': '+s.total).join(', ')}>
            {dados.semanas.map((s,i)=><div className="ng-bar-col" key={s.data}><span>{s.total}</span><div className={'ng-bar '+(i===7?'current':'')} style={{height:Math.max(2, 125*s.total/Math.max(1,...dados.semanas.map(x=>x.total)))+'px'}}/><small>{dataBR(s.data).slice(0,5)}</small></div>)}
          </div></article>
        <article className="ng-card"><header className="ng-section-heading"><h2>Próximos atendimentos</h2><button className="ng-link" onClick={()=>navegar('agenda')}>Agenda →</button></header>
          {dados.proximos.length ? dados.proximos.map(a=><button className="ng-upcoming" key={a.id} onClick={()=>abrir(a.id)}><span><small>{dataBR(a.data)}</small><strong>{hora(a.horario)}</strong></span><span><b>{a.cliente}</b><small>{a.descricao}</small></span><span>›</span></button>) : <div className="ng-empty">Nenhuma sessão confirmada futura.</div>}</article>
      </div>
      <article className="ng-card ng-table-card"><header className="ng-section-heading"><h2>Pedidos recentes</h2><button className="ng-link" onClick={()=>navegar('agendamentos')}>Ver todos →</button></header><Tabela itens={dados.recentes} abrir={abrir}/></article>
      <article className="ng-card ng-whatsapp"><span className="ng-wa-icon">✉</span><div><h2>Atendimento pelo Chatwoot</h2><p className="ng-muted">Acesse as conversas do seu agente e responda pelo painel.</p></div><button className="ng-primary" onClick={()=>navegar('conversas')}>Abrir conversas →</button></article>
    </>}
  </Estado>;
}

function Pagina({ atual, mais, onChange }) { return <div className="ng-pagination"><button className="ng-outline" disabled={atual===1} onClick={()=>onChange(atual-1)}>← Anterior</button><span>Página {atual}</span><button className="ng-outline" disabled={!mais} onClick={()=>onChange(atual+1)}>Próxima →</button></div>; }

function Agendamentos({ request, abrir, revisao }) {
  const [status,setStatus] = useState('');
  const [busca,setBusca] = useState('');
  const [aplicada,setAplicada] = useState('');
  const [pagina,setPagina] = useState(1);
  const estado = useCarregar(request,'/painel/agendamentos'+query({status,busca:aplicada,pagina}),revisao);
  return <>
    <section className="ng-toolbar"><div className="ng-tabs">{[['','Todos'],...Object.entries(STATUS)].map(([v,l])=><button key={v} className={status===v?'selected':''} onClick={()=>{setStatus(v);setPagina(1);}}>{l}</button>)}</div>
      <form className="ng-search" onSubmit={e=>{e.preventDefault();setAplicada(busca.trim());setPagina(1);}}><input aria-label="Buscar por cliente ou protocolo" value={busca} onChange={e=>setBusca(e.target.value)} placeholder="Cliente ou protocolo"/><button className="ng-outline">Buscar</button></form></section>
    <article className="ng-card ng-table-card"><Estado {...estado} tentar={estado.recarregar}><Tabela itens={estado.dados?.itens} abrir={abrir}/></Estado></article>
    <Pagina atual={pagina} mais={estado.dados?.tem_mais} onChange={setPagina}/>
  </>;
}

function Agenda({ request, abrir, revisao }) {
  const [inicio,setInicio] = useState(()=>{const d=new Date();d.setDate(d.getDate()-(d.getDay()+6)%7); return dataISO(d);});
  const fim = new Date(inicio+'T12:00:00'); fim.setDate(fim.getDate()+6);
  const [pagina,setPagina] = useState(1);
  const estado = useCarregar(request,'/painel/agendamentos'+query({status:'confirmado',inicio,fim:dataISO(fim),agenda:true,limite:100,pagina}),revisao);
  const mover = n => {const d = new Date(inicio+'T12:00:00');d.setDate(d.getDate()+n);setInicio(dataISO(d));setPagina(1);};
  const dias = Array.from({length:7},(_,i)=>{const d=new Date(inicio+'T12:00:00');d.setDate(d.getDate()+i);return d;});
  return <><div className="ng-toolbar"><div className="ng-date-range"><button className="ng-outline" onClick={()=>mover(-7)} aria-label="Semana anterior">←</button><h2>{dataBR(inicio)} — {dataBR(dataISO(fim))}</h2><button className="ng-outline" onClick={()=>mover(7)} aria-label="Próxima semana">→</button></div>
    <label className="ng-muted ng-small">Início da semana <input type="date" value={inicio} onChange={e=>{if(e.target.value){setInicio(e.target.value);setPagina(1);}}}/></label></div>
    <Estado {...estado} tentar={estado.recarregar}><div className="ng-calendar">{dias.map(d=>{const iso=dataISO(d);return <article className="ng-card ng-day" key={iso}><header><span>{d.toLocaleDateString('pt-BR',{weekday:'short'})}</span><strong>{d.getDate()}</strong></header>{estado.dados?.itens.filter(a=>a.data===iso).map(a=><button key={a.id} className="ng-session" onClick={()=>abrir(a.id)}><b>{hora(a.horario)}</b><span>{a.cliente}</span></button>)}{!estado.dados?.itens.some(a=>a.data===iso) && <small className="ng-muted">Livre</small>}</article>;})}</div></Estado>
    <Pagina atual={pagina} mais={estado.dados?.tem_mais} onChange={setPagina}/></>;
}

function Detalhe({ id, request, token, fechar, alterado, onExpirar }) {
  const estado = useCarregar(request,'/painel/agendamentos/'+id);
  const [erro,setErro] = useState('');
  const [pendente,setPendente] = useState(false);
  const [confirmar,setConfirmar] = useState(null);
  const a = estado.dados;
  async function mudar(s) {
    setPendente(true);setErro('');
    try { await request('/painel/agendamentos/'+id+'/status',{method:'PATCH',body:JSON.stringify({status:s})});setConfirmar(null);estado.recarregar();alterado(); }
    catch(e){setErro(e.message);}finally{setPendente(false);}
  }
  useEffect(()=>{const esc=e=>{if(e.key==='Escape')fechar();};window.addEventListener('keydown',esc);return()=>window.removeEventListener('keydown',esc);},[fechar]);
  return <div className="ng-overlay" onClick={fechar}><section className="ng-detail ng-card" role="dialog" aria-modal="true" aria-label={'Pedido #'+id} onClick={e=>e.stopPropagation()}>
    <header className="ng-section-heading"><h2>Pedido #{id}</h2><button className="ng-outline" onClick={fechar} aria-label="Fechar detalhes">✕</button></header>
    <Estado {...estado} tentar={estado.recarregar}>{a && <><div className="ng-detail-person"><Cliente nome={a.cliente} id={a.id}/><Tag status={a.status}/></div>
      <div className="ng-detail-grid"><div><small>WhatsApp</small><strong>{a.whatsapp}</strong></div><div><small>Data e horário</small><strong>{dataBR(a.data)} · {hora(a.horario)}</strong></div><div><small>Nascimento</small><strong>{dataBR(a.data_nascimento)}</strong></div><div><small>Solicitado em</small><strong>{new Date(a.criado_em).toLocaleDateString('pt-BR')}</strong></div></div>
      {a.arquivos?.some(f=>f.tipo==='autorizacao_responsavel')&&<p className="ng-warning">Conferir os documentos originais do responsável presencialmente antes da sessão.</p>}
      <h3>Ideia da tatuagem</h3><p className="ng-description">{a.descricao}</p>
      <h3>Arquivos</h3>{a.arquivos?.length?a.arquivos.map(f=><button className="ng-file" key={f.id} onClick={async()=>{try{await baixarArquivo(token,a.id,f);}catch(e){if(e.status===401)onExpirar();else setErro(e.message);}}}>{f.tipo==='referencia'?'Referência':'Autorização'} · {f.nome} ↓</button>):<p className="ng-muted">Sem arquivos enviados.</p>}
      {erro&&<div className="ng-error" role="alert">{erro}</div>}
      {confirmar ? <div className="ng-warning"><p>Alterar status para <b>{STATUS[confirmar]}</b>? Essa alteração não envia uma mensagem automaticamente.</p><div className="ng-actions"><button disabled={pendente} className="ng-primary" onClick={()=>mudar(confirmar)}>{pendente?'Salvando…':'Confirmar alteração'}</button><button className="ng-outline" disabled={pendente} onClick={()=>setConfirmar(null)}>Voltar</button></div></div> : <div className="ng-actions">
      {a.status==='pendente'&&<><button className="ng-primary" onClick={()=>setConfirmar('confirmado')}>Aprovar pedido</button><button className="ng-outline" onClick={()=>setConfirmar('recusado')}>Recusar</button></>}
      {a.status==='confirmado'&&<button className="ng-primary" onClick={()=>setConfirmar('concluido')}>Concluir sessão</button>}
      {['pendente','confirmado'].includes(a.status)&&<button className="ng-outline" onClick={()=>setConfirmar('cancelado')}>Cancelar pedido</button>}</div>}
      </>}</Estado></section></div>;
}

export default function PainelTatuador({ token,tatuador,onExpirar,onVoltar,onSair,saindo,erroSessao }) {
  const [aba,setAba] = useState('resumo');
  const [id,setId] = useState(null);
  const [revisao,setRevisao] = useState(0);
  const request = useCallback(async (path,options)=>{
    try { return await privado(token,path,options); }
    catch(e) { if(e.status===401) onExpirar(); throw e; }
  },[token,onExpirar]);
  const fechar = useCallback(()=>setId(null),[]);
  const titles = {resumo:'Olá, '+tatuador.nome.split(' ')[0]+'.',agendamentos:'Agendamentos',agenda:'Agenda',conversas:'Conversas'};
  const subtitles = {resumo:'Acompanhe os pedidos e as sessões do seu estúdio.',agendamentos:'Analise as solicitações enviadas pelos clientes.',agenda:'Organize seus atendimentos confirmados.',conversas:'Atendimento integrado ao Chatwoot.'};
  return <div className="ng-admin"><aside className="ng-sidebar">
    <button className="ng-brand" onClick={()=>setAba('resumo')}><img src="/images/Compass_Logo_Outline.jpeg" alt=""/><span>Newgate <em>Tattoo’s</em><small>Painel do tatuador</small></span></button>
    <nav aria-label="Painel do tatuador">{NAV.map(([v,i,l])=><button key={v} aria-current={aba===v?'page':undefined} className={aba===v?'active':''} onClick={()=>setAba(v)}><span aria-hidden="true">{i}</span>{l}</button>)}</nav>
    <button className="ng-site-link" onClick={onVoltar}>← Ver site público</button>
    <div className="ng-account"><span className="ng-avatar">{iniciais(tatuador.nome)}</span><div><strong>{tatuador.nome}</strong><small>Tatuador</small></div><button className="ng-outline" disabled={saindo} onClick={onSair}>{saindo?'…':'Sair'}</button></div>
    </aside><main className="ng-main"><header className="ng-page-heading"><div><h1>{titles[aba]}</h1><p>{subtitles[aba]}</p></div><span className="ng-date">{new Date().toLocaleDateString('pt-BR',{day:'numeric',month:'long',year:'numeric',timeZone:'America/Fortaleza'})}</span></header>
    {erroSessao&&<div className="ng-error" role="alert">{erroSessao}</div>}
    {aba==='resumo'&&<Resumo request={request} navegar={setAba} abrir={setId} revisao={revisao}/>}
    {aba==='agendamentos'&&<Agendamentos request={request} abrir={setId} revisao={revisao}/>}
    {aba==='agenda'&&<Agenda request={request} abrir={setId} revisao={revisao}/>}
    {aba==='conversas'&&<ConversasPage request={request}/>}
    </main>{id!==null&&<Detalhe id={id} request={request} token={token} fechar={fechar} alterado={()=>setRevisao(v=>v+1)} onExpirar={onExpirar}/>}</div>;
}
