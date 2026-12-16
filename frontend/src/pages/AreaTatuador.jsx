import { useCallback, useEffect, useState } from 'react';
import { apagarToken, carregarToken, login, privado, salvarToken } from '../services/painelService';
import PainelTatuador from './PainelTatuador';

export default function AreaTatuador({ onVoltar }) {
  const [token, setToken] = useState(carregarToken);
  const [tatuador, setTatuador] = useState(null);
  const [email, setEmail] = useState('');
  const [senha, setSenha] = useState('');
  const [mostrar, setMostrar] = useState(false);
  const [erro, setErro] = useState('');
  const [carregando, setCarregando] = useState(Boolean(token));
  const [enviando, setEnviando] = useState(false);
  const [sairPendente, setSairPendente] = useState(false);

  const expirar = useCallback((mensagem = 'Sua sessão terminou. Entre novamente.') => {
    apagarToken();
    setToken(null);
    setTatuador(null);
    setErro(mensagem);
    setCarregando(false);
  }, []);

  useEffect(() => {
    if (!token) return;
    let ativo = true;
    privado(token, '/auth/me')
      .then(perfil => { if (ativo) setTatuador(perfil); })
      .catch(e => { if (ativo) expirar(e.status === 401 ? undefined : 'Não foi possível validar a sessão. Entre novamente.'); })
      .finally(() => { if (ativo) setCarregando(false); });
    return () => { ativo = false; };
  }, [token, expirar]);

  async function entrar(e) {
    e.preventDefault();
    if (enviando) return;
    setErro('');
    setEnviando(true);
    try {
      const dados = await login(email.trim(), senha);
      salvarToken(dados.access_token);
      setTatuador(dados.tatuador);
      setToken(dados.access_token);
      setSenha('');
    } catch (e) {
      setErro(e.message === 'Failed to fetch' ? 'API indisponível. Verifique se o servidor está em execução.' : e.message);
    } finally {
      setEnviando(false);
    }
  }

  async function sair() {
    setSairPendente(true);
    try {
      await privado(token, '/auth/logout', { method: 'POST' });
      expirar('');
    } catch (e) {
      if (e.status === 401) expirar('');
      else setErro('Não foi possível revogar a sessão no servidor. Tente sair novamente.');
    } finally { setSairPendente(false); }
  }

  if (carregando) return <main className="ng-auth-loading" role="status">Validando sessão…</main>;
  if (token && tatuador) return <PainelTatuador token={token} tatuador={tatuador} onExpirar={expirar}
    onVoltar={onVoltar} onSair={sair} saindo={sairPendente} erroSessao={erro} />;

  return (
    <main className="ng-login">
      <section className="ng-login-visual">
        <button className="ng-brand" onClick={onVoltar}><img src="/images/Compass_Logo_Outline.jpeg" alt="" /> Newgate <em>Tattoo’s</em></button>
        <div className="ng-login-copy">
          <span className="ng-eyebrow">Área do tatuador</span>
          <h1>Você cuida da <em>arte.</em><br/>O painel cuida da agenda.</h1>
          <p>Agendamentos, clientes e conversas do WhatsApp em um só lugar.</p>
        </div>
      </section>
      <section className="ng-login-form-wrap">
        <form className="ng-login-form" onSubmit={entrar}>
          <button type="button" className="ng-link" onClick={onVoltar}>← Voltar ao site</button>
          <div><h2>Entrar no <em>painel</em></h2><p className="ng-muted">Use o e-mail cadastrado pelo estúdio.</p></div>
          {erro && <div className="ng-error" role="alert">{erro}</div>}
          <label>E-mail<input required type="email" autoComplete="username" maxLength={254} value={email}
            onChange={e => setEmail(e.target.value)} placeholder="seuemail@estudio.com" /></label>
          <label>Senha<div className="ng-password"><input aria-label="Senha" required type={mostrar ? 'text' : 'password'} autoComplete="current-password" maxLength={256}
            value={senha} onChange={e => setSenha(e.target.value)} placeholder="Sua senha" />
            <button type="button" aria-label={mostrar ? 'Ocultar senha' : 'Mostrar senha'} onClick={() => setMostrar(v => !v)}>{mostrar ? 'Ocultar' : 'Mostrar'}</button></div></label>
          <button className="ng-primary ng-login-submit" type="submit" disabled={enviando}>{enviando ? 'Entrando…' : 'Entrar no painel →'}</button>
          <p className="ng-muted ng-small">Ainda não tem acesso? Solicite seu cadastro ao responsável pelo estúdio.</p>
        </form>
      </section>
    </main>
  );
}
