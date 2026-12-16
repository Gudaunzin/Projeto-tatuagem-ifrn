import { useEffect, useRef, useState } from 'react';
import { query } from '../services/painelService';

const labels = {open:'Aberta',resolved:'Resolvida',pending:'Pendente',snoozed:'Adiada'};
const hora = n => n ? new Date(Number(n)*1000).toLocaleString('pt-BR',{day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit'}) : '';
const initial = n => (n||'?').split(' ').slice(0,2).map(x=>x[0]).join('').toUpperCase();

export default function ConversasPage({ request }) {
  const [status,setStatus]=useState('all');
  const [pagina,setPagina]=useState(1);
  const [lista,setLista]=useState(null);
  const [erroLista,setErroLista]=useState('');
  const [atualizar,setAtualizar]=useState(0);
  const [id,setId]=useState(null);
  const [chat,setChat]=useState(null);
  const [erro,setErro]=useState('');
  const [texto,setTexto]=useState('');
  const [enviando,setEnviando]=useState(false);
  const [antigas,setAntigas]=useState([]);
  const [cursor,setCursor]=useState(null);
  const [mais,setMais]=useState(false);
  const [buscando,setBuscando]=useState(false);
  const chatId=useRef(id);
  useEffect(()=>{chatId.current=id;},[id]);
  const fim=useRef(null);

  useEffect(()=>{
    let ativo=true;
    async function load(){
      try{
        const d=await request('/conversas'+query({status,pagina}));
        if(ativo){setLista(d);setErroLista('');}
      }catch(e){if(ativo){setErroLista(e.message);setLista(null);}}
    }
    setLista(null);setErroLista('');load();
    const timer=setInterval(load,20000);
    return()=>{ativo=false;clearInterval(timer);};
  },[request,status,pagina,atualizar]);
  useEffect(()=>{
    if(!id)return;
    let ativo=true;
    let primeiro=true;
    async function load(){
      try{
        const d=await request('/conversas/'+id+'/mensagens');
        if(ativo){setChat(d);setErro('');if(primeiro){setCursor(d.antes);setMais(d.tem_mais);primeiro=false;}}
      }catch(e){if(ativo){setErro(e.message);setChat(null);}}
    }
    setChat(null);setErro('');setAntigas([]);setCursor(null);setMais(false);
    load();const timer=setInterval(load,15000);
    return()=>{ativo=false;clearInterval(timer);};
  },[request,id,atualizar]);

  const ultimaId=chat?.mensagens?.at(-1)?.id;
  useEffect(()=>{fim.current?.scrollIntoView({block:'nearest'});},[id,ultimaId]);

  async function anteriores(){
    if(!cursor||buscando)return;
    const atual=id;
    setBuscando(true);setErro('');
    try{
      const d=await request('/conversas/'+id+'/mensagens'+query({antes:cursor}));
      if(chatId.current===atual){setAntigas(v=>[...d.mensagens,...v]);setCursor(d.antes);setMais(d.tem_mais);}
    }catch(e){if(chatId.current===atual)setErro(e.message);}
    finally{setBuscando(false);}
  }
  async function enviar(e){
    e.preventDefault();
    if(!texto.trim()||enviando||!chat?.conversa.pode_responder)return;
    const atual=id;
    setEnviando(true);setErro('');
    try{
      const m=await request('/conversas/'+atual+'/mensagens',{method:'POST',body:JSON.stringify({conteudo:texto.trim()})});
      if(chatId.current===atual){setTexto('');setChat(d=>d?{...d,mensagens:[...d.mensagens.filter(x=>x.id!==m.id),m]}:d);}
    }catch(e){if(chatId.current===atual)setErro('Mensagem não confirmada: '+e.message+' Confira o histórico antes de reenviar.');}
    finally{setEnviando(false);}
  }
  function selecionar(c){if(c.id!==id){setId(c.id);setTexto('');setErro('');setChat(null);setAntigas([]);}}
  const msgs=[...new Map([...antigas,...(chat?.mensagens||[])].map(m=>[m.id,m])).values()].sort((a,b)=>a.id-b.id);
  return <section className="ng-card ng-chat">
    <aside className="ng-chat-list"><div className="ng-section-heading"><h2>Caixa de entrada</h2><button className="ng-outline" onClick={()=>setAtualizar(v=>v+1)} aria-label="Atualizar conversas" title="Atualizar">↻</button></div>
      <select aria-label="Filtrar conversas" value={status} onChange={e=>{setStatus(e.target.value);setPagina(1);}}><option value="all">Todas as conversas</option>{Object.entries(labels).map(([v,l])=><option key={v} value={v}>{l}</option>)}</select>
      {erroLista?<div className="ng-error" role="alert">{erroLista}<button className="ng-link" onClick={()=>setAtualizar(v=>v+1)}>Tentar novamente</button></div>:!lista?<div className="ng-empty">Carregando…</div>:<>
      <div className="ng-chat-contacts">{lista.itens.length?lista.itens.map(c=><button className={'ng-contact '+(id===c.id?'active':'')} key={c.id} onClick={()=>selecionar(c)}><span className="ng-avatar">{initial(c.nome)}</span><span><strong>{c.nome}</strong><small>{c.ultima_mensagem||labels[c.status]||'Conversa'}</small></span>{c.nao_lidas>0&&<b className="ng-unread">{c.nao_lidas}</b>}</button>):<div className="ng-empty">Nenhuma conversa atribuída a você nesta página.</div>}</div>
      <div className="ng-pagination"><button className="ng-outline" disabled={pagina===1} onClick={()=>setPagina(p=>p-1)}>←</button><span>Página {pagina}</span><button className="ng-outline" disabled={!lista.tem_mais} onClick={()=>setPagina(p=>p+1)}>→</button></div></>}
      <p className="ng-muted ng-small">Somente conversas atribuídas ao seu agente no Chatwoot.</p>
    </aside>
    <div className="ng-chat-area">
      {!id?<div className="ng-chat-empty"><span>✉</span><h2>Selecione uma conversa</h2><p>As mensagens são sincronizadas com o Chatwoot.</p></div>:<>
      <header className="ng-chat-header"><div><h2>{chat?.conversa.nome||'Conversa #'+id}</h2><small>{chat?labels[chat.conversa.status]||chat.conversa.status:'Carregando…'}</small></div><button className="ng-outline" onClick={()=>setId(null)}>Fechar</button></header>
      <div className="ng-messages" role="log" aria-label="Histórico de mensagens">
        {mais&&<button className="ng-link ng-older" onClick={anteriores} disabled={buscando}>{buscando?'Carregando…':'Ver mensagens anteriores'}</button>}
        {!chat&&!erro&&<div className="ng-empty">Carregando mensagens…</div>}
        {chat&&!msgs.length&&<div className="ng-empty">Sem mensagens de texto.</div>}
        {msgs.map(m=><div key={m.id} className={'ng-bubble '+m.tipo}><span>{m.conteudo|| (m.tem_anexo?'[Anexo — consulte no Chatwoot]':'[Mensagem sem texto]')}</span><small>{hora(m.criado_em)}{m.status==='failed'?' · Falha no envio':''}</small></div>)}
        <div ref={fim}/>
      </div>
      {erro&&<div className="ng-error" role="alert">{erro}</div>}
      {chat&&!chat.conversa.pode_responder&&<div className="ng-warning">Este canal não aceita resposta de texto agora. Confira a janela de atendimento e os modelos autorizados no Chatwoot.</div>}
      <form className="ng-composer" onSubmit={enviar}><textarea aria-label="Mensagem" placeholder="Escreva sua resposta…" value={texto} maxLength={4000} onChange={e=>setTexto(e.target.value)} disabled={!chat?.conversa.pode_responder||enviando}/><button className="ng-primary" disabled={!texto.trim()||!chat?.conversa.pode_responder||enviando}>{enviando?'Enviando…':'Enviar →'}</button></form></>}
    </div>
  </section>;
}
