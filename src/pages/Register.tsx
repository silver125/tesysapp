import { MEDICAL_SEGMENTS, medicalSegment } from '../lib/segments';
import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../context/useAuth';
import { TessyMark, WaIcon } from '../components/ui';
import type { UserRole } from '../types';
import { dashboardPathForRole, normalizeUserRole } from '../lib/authRoutes';
import { EMAIL_CONFIRMATION_REQUIRED } from '../lib/pendingRegistration';

type FormData = {
  role: UserRole | null;
  name: string;
  crm: string;
  crmState: string;
  specialty: string;
  company: string;
  whatsapp: string;
  whatsappConnectionOnly: boolean;
  email: string;
  password: string;
  privacyAccepted: boolean;
};

const INITIAL: FormData = {
  role: null, name: '', crm: '', crmState: '', specialty: '', company: '', whatsapp: '', whatsappConnectionOnly: true, email: '', password: '', privacyAccepted: false,
};

const BR_STATES = [
  'SP','AC','AL','AP','AM','BA','CE','DF','ES','GO',
  'MA','MT','MS','MG','PA','PB','PR','PE','PI','RJ',
  'RN','RS','RO','RR','SC','SE','TO',
];

const SPECIALTIES = MEDICAL_SEGMENTS;

export default function Register() {
  const { register, isLoading } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const roleParam = searchParams.get('perfil');
  const initialRole: UserRole | null = roleParam === 'representante' ? 'empresa' : roleParam === 'medico' || roleParam === 'empresa' ? roleParam : null;
  const [step, setStep] = useState(initialRole ? 1 : 0);
  const [data, setData] = useState<FormData>({ ...INITIAL, role: initialRole });
  const [error, setError] = useState('');
  const [emailConfirmationSent, setEmailConfirmationSent] = useState(false);

  const totalSteps = 3;
  const update = <K extends keyof FormData>(k: K, v: FormData[K]) =>
    setData(prev => ({ ...prev, [k]: v }));

  const canAdvance = () => {
    if (step === 0) return data.role !== null;
    if (step === 1) {
      if (data.role === 'medico') {
        const hasValidWhatsapp = data.whatsapp.trim() === '' || normalizePhone(data.whatsapp).length >= 12;
        return data.name.trim().length > 2 && data.crm.trim().length >= 4 && data.crmState !== '' && Boolean(medicalSegment(data.specialty)) && hasValidWhatsapp;
      }
      return Boolean(medicalSegment(data.specialty)) && data.company.trim().length > 2 && normalizePhone(data.whatsapp).length >= 12;
    }
    if (step === 2) {
      return /^\S+@\S+\.\S+$/.test(data.email.trim()) && data.password.length >= 6 && data.privacyAccepted;
    }
    return false;
  };

  const next = () => { setError(''); if (step < totalSteps - 1) setStep(s => s + 1); };
  const back = () => { setError(''); if (step > 0) setStep(s => s - 1); };

  const pickRole = (r: UserRole) => {
    update('role', r);
    update('specialty', '');
    setError('');
    setTimeout(() => setStep(1), 120);
  };

  const submit = async () => {
    if (isLoading || !canAdvance()) return;
    setError('');
    try {
      await register({
        name: data.role === 'medico' ? data.name : data.company,
        email: data.email,
        password: data.password,
        role: data.role!,
        specialty: medicalSegment(data.specialty),
        crm: data.role === 'medico' ? data.crm.trim() : undefined,
        crmState: data.role === 'medico' ? data.crmState : undefined,
        company: data.role === 'empresa' ? data.company : undefined,
        whatsapp: data.whatsapp.trim() ? normalizePhone(data.whatsapp) : undefined,
        whatsappConnectionOnly: data.role === 'medico' ? data.whatsappConnectionOnly : undefined,
        privacyAccepted: data.privacyAccepted,
      });
      const dest = dashboardPathForRole(normalizeUserRole(data.role));
      navigate(dest ?? '/entrar', { replace: true });
    } catch (err) {
      if (err instanceof Error && err.message === EMAIL_CONFIRMATION_REQUIRED) {
        setEmailConfirmationSent(true);
        setError('');
        return;
      }
      setError(err instanceof Error ? err.message : 'Erro ao criar conta.');
      requestAnimationFrame(()=>document.querySelector('[role=alert]')?.scrollIntoView({block:'center'}));
    }
  };

  const stepLabels = [
    'Quem é você?',
    data.role === 'empresa' ? 'Sua marca ou empresa' : 'Seus dados',
    'Acesso',
  ];

  const ready = canAdvance() && !isLoading;

  return (
    <div style={{
      minHeight: '100vh', display: 'flex', flexDirection: 'column',
      color: 'var(--ink)', background: 'var(--bg)',
    }}>

      {/* ── Header ── */}
      <header style={{
        padding: '16px clamp(20px, 5vw, 72px)',
        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
        borderBottom: '1px solid var(--line)', position: 'sticky', top: 0, zIndex: 10,
        background: 'rgba(247,248,255,0.92)', backdropFilter: 'blur(14px)',
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          {step > 0 && (
            <button onClick={back} style={{
              width: 38, height: 38, borderRadius: 8,
              background: '#fff', border: '1px solid var(--line)', cursor: 'pointer',
              color: 'var(--ink-2)', display: 'flex', alignItems: 'center', justifyContent: 'center',
              padding: 0, marginRight: 2,
            }}>
              <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                <path d="M12 4L6 10L12 16" />
              </svg>
            </button>
          )}
          <Link to="/" style={{ display: 'flex', alignItems: 'center', gap: 8, textDecoration: 'none' }}>
            <TessyMark size={38} />
            <div>
              <div style={{ fontWeight: 560, fontSize: 19, letterSpacing: 0, lineHeight: 1, color: 'var(--accent-ink)' }}>
                Tessy<span style={{ color: 'var(--lavender)' }}>.app</span>
              </div>
              <div style={{ fontSize: 10, color: 'var(--muted)', letterSpacing: '0.12em', textTransform: 'uppercase', marginTop: 3 }}>
                saúde + negócios
              </div>
            </div>
          </Link>
        </div>
        <Link to="/entrar" style={{ fontSize: 14, fontWeight: 560, color: 'var(--accent-ink)', textDecoration: 'none' }}>
          Entrar
        </Link>
      </header>

      {/* ── Step dots ── */}
      <div style={{ display: 'flex', justifyContent: 'center', gap: 8, paddingTop: 20 }}>
        {Array.from({ length: totalSteps }).map((_, i) => (
          <div key={i} style={{
            height: 4, borderRadius: 999,
            width: i === step ? 24 : 8,
            background: i <= step ? 'var(--accent)' : 'rgba(26,27,46,0.10)',
            transition: 'width 0.3s ease, background 0.3s ease',
          }} />
        ))}
      </div>

      {/* ── Content ── */}
      <main className="tessy-register-main" style={{ flex: 1, maxWidth: 460, width: '100%', margin: '0 auto', padding: '34px 24px 28px' }}>

        {/* Title */}
        <div style={{ marginBottom: 26 }}>
          <p style={{ fontSize: 12, color: 'var(--muted)', fontWeight: 560, marginBottom: 8, letterSpacing: '0.06em', textTransform: 'uppercase' }}>
            Etapa {step + 1} de {totalSteps} · {stepLabels[step]}
          </p>
          <h1 className="tessy-auth-title" style={{ fontSize: 38, fontWeight: 560, letterSpacing: 0, lineHeight: 1.08, color: 'var(--accent-ink)' }}>
            {step === 0 && <>Escolha seu perfil<span style={{ color: 'var(--accent)' }}>.</span></>}
            {step === 1 && data.role === 'medico' && <>Dados profissionais<span style={{ color: 'var(--accent)' }}>.</span></>}
            {step === 1 && data.role === 'empresa' && <>Dados comerciais<span style={{ color: 'var(--accent)' }}>.</span></>}
            {step === 2 && <>Crie seu acesso<span style={{ color: 'var(--accent)' }}>.</span></>}
          </h1>
          <p style={{ marginTop: 12, fontSize: 15, color: 'var(--ink-2)', lineHeight: 1.55 }}>
            {step === 0 && 'Médicos e empresas. O cadastro de empresa está liberado para testes agora.'}
            {step === 1 && data.role === 'medico' && 'Esses dados ajudam empresas a entenderem seu perfil profissional.'}
            {step === 1 && data.role === 'empresa' && 'Configure o contato que médicos usarão para falar com seu representante.'}
            {step === 2 && 'Use um e-mail profissional para acessar sua conta com segurança.'}
          </p>
        </div>

        {/* Confirmação de e-mail pendente */}
        {emailConfirmationSent && (
          <div style={{
            marginBottom: 20, padding: '16px 16px', borderRadius: 10,
            background: 'rgba(74,168,255,0.08)', border: '1px solid rgba(74,168,255,0.28)',
            color: 'var(--accent-ink)', fontSize: 14, lineHeight: 1.55,
          }}>
            <strong style={{ display: 'block', marginBottom: 6 }}>Quase lá — confirme seu e-mail</strong>
            Enviamos um link para <strong>{data.email}</strong>. Abra o e-mail, clique em confirmar e depois{' '}
            <Link to="/entrar" style={{ color: 'var(--accent-ink)', fontWeight: 560 }}>faça login</Link>.
            <span style={{ display: 'block', marginTop: 8, fontSize: 13, color: 'var(--ink-2)' }}>
              Não encontrou? Verifique spam ou aguarde alguns minutos.
            </span>
          </div>
        )}

        {/* Error */}
        {error && (
          <div role="alert" style={{
            marginBottom: 20, padding: '13px 14px', borderRadius: 8,
            background: 'rgba(232,69,69,0.08)', border: '1px solid rgba(232,69,69,0.22)',
            color: 'var(--danger)', fontSize: 14,
          }}>
            {error}
            {(/já está cadastrado|conta foi criada/.test(error)) && <Link to="/entrar" state={{email:data.email.trim()}} style={{display:'block',marginTop:8,fontWeight:600}}>Entrar com este e-mail</Link>}
          </div>
        )}

        {/* ── STEP 0: Role ── */}
        {step === 0 && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            {([
              { role: 'medico' as UserRole, code: 'M', title: 'Sou médico', desc: 'Veja produtos, eventos e representantes da sua área' },
              { role: 'empresa' as UserRole, code: 'E', title: 'Sou representante', desc: 'Cadastre suas marcas e regiões de atendimento' },
            ]).map(opt => {
              const active = data.role === opt.role;
              return (
                <button
                  key={opt.role}
                  type="button"
                  onClick={() => pickRole(opt.role)}
                  style={{
                    textAlign: 'left', padding: '18px 16px',
                    borderRadius: 8, border: `1.5px solid ${active ? 'var(--accent)' : 'var(--line)'}`,
                    background: active ? 'var(--accent-soft)' : '#fff',
                    cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 16,
                    transition: 'border-color 0.15s, background 0.15s',
                    WebkitTapHighlightColor: 'transparent',
                    boxShadow: active ? '0 12px 28px rgba(74,168,255,0.10)' : 'var(--shadow-sm)',
                  }}
                >
                  <div style={{
                    width: 46, height: 46, borderRadius: 8, flexShrink: 0,
                    background: active ? 'var(--accent-ink)' : 'var(--chip)',
                    color: active ? '#fff' : 'var(--ink-2)',
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    fontSize: 16, fontWeight: 560,
                  }}>
                    {opt.code}
                  </div>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontSize: 17, fontWeight: 560, color: 'var(--accent-ink)' }}>{opt.title}</div>
                    <div style={{ fontSize: 13, color: 'var(--ink-2)', marginTop: 3, lineHeight: 1.4 }}>{opt.desc}</div>
                  </div>
                  <div style={{
                    width: 24, height: 24, borderRadius: '50%', flexShrink: 0,
                    background: active ? 'var(--accent)' : 'transparent',
                    border: `2px solid ${active ? 'var(--accent)' : 'rgba(26,27,46,0.14)'}`,
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    color: '#fff', fontSize: 13, fontWeight: 560,
                    transition: 'all 0.15s',
                  }}>
                    {active && '✓'}
                  </div>
                </button>
              );
            })}
            <p style={{ textAlign: 'center', fontSize: 13, color: '#777487', marginTop: 4 }}>
              Selecione para continuar
            </p>
          </div>
        )}

        {/* ── STEP 1: Medico ── */}
        {step === 1 && data.role === 'medico' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 28 }}>
            <BigField
              label="Nome completo"
              type="text"
              value={data.name}
              onChange={v => update('name', v)}
              placeholder="Ana Silva"
              autoComplete="name"
            />

            <div style={{ display: 'flex', gap: 12 }}>
              <div style={{ flex: 1 }}>
                <div style={{ fontSize: 14, fontWeight: 600, color: 'var(--ink-2)', marginBottom: 10 }}>
                  CRM <span style={{ color: 'var(--danger)', fontSize: 12 }}>*</span>
                </div>
                <input
                  type="text"
                  inputMode="numeric"
                  value={data.crm}
                  onChange={e => update('crm', e.target.value.replace(/\D/g, '').slice(0, 8))}
                  placeholder="123456"
                  style={{
                    width: '100%', padding: '13px 14px', borderRadius: 8,
                    border: '1.5px solid var(--line)', background: '#fff',
                    color: 'var(--ink)', fontSize: 16, outline: 'none',
                    transition: 'border-color 0.15s', boxSizing: 'border-box',
                  }}
                  onFocus={e => e.target.style.borderColor = 'var(--accent)'}
                  onBlur={e => e.target.style.borderColor = 'var(--line)'}
                />
              </div>
              <div style={{ width: 90 }}>
                <div style={{ fontSize: 14, fontWeight: 600, color: 'var(--ink-2)', marginBottom: 10 }}>
                  Estado <span style={{ color: 'var(--danger)', fontSize: 12 }}>*</span>
                </div>
                <select
                  value={data.crmState}
                  onChange={e => update('crmState', e.target.value)}
                  style={{
                    width: '100%', padding: '13px 8px', borderRadius: 8,
                    border: '1.5px solid var(--line)', background: '#fff',
                    color: data.crmState ? 'var(--ink)' : 'var(--muted)',
                    fontSize: 15, fontWeight: 560, outline: 'none',
                    appearance: 'none', textAlign: 'center', cursor: 'pointer',
                    transition: 'border-color 0.15s', boxSizing: 'border-box',
                  }}
                  onFocus={e => e.target.style.borderColor = 'var(--accent)'}
                  onBlur={e => e.target.style.borderColor = 'var(--line)'}
                >
                  <option value="">UF</option>
                  {BR_STATES.map(s => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
            </div>

            <div>
              <div style={{ fontSize: 14, fontWeight: 600, color: 'var(--ink-2)', marginBottom: 12 }}>
                Especialidade
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                {SPECIALTIES.map(s => {
                  const sel = data.specialty === s;
                  return (
                    <button
                      key={s}
                      type="button"
                      onClick={() => update('specialty', sel ? '' : s)}
                      style={{
                        padding: '8px 14px', borderRadius: 999,
                        border: `1.5px solid ${sel ? 'var(--accent)' : 'rgba(26,27,46,0.10)'}`,
                        background: sel ? '#EEF4FF' : '#fff',
                        color: sel ? 'var(--accent)' : 'var(--ink-2)',
                        fontSize: 13, fontWeight: sel ? 700 : 500, cursor: 'pointer',
                        transition: 'all 0.15s',
                        WebkitTapHighlightColor: 'transparent',
                      }}
                    >
                      {s}
                    </button>
                  );
                })}
              </div>
            </div>

            <div style={{
              padding: 14,
              borderRadius: 14,
              background: '#fff',
              border: '1px solid var(--line)',
              boxShadow: '0 2px 10px rgba(90,80,130,0.04)',
            }}>
              <div style={{ fontSize: 14, fontWeight: 600, color: 'var(--ink-2)', marginBottom: 10 }}>
                WhatsApp profissional
              </div>
              <div style={{ position: 'relative' }}>
                <span style={{
                  position: 'absolute', left: 14, top: '50%', transform: 'translateY(-50%)',
                  color: '#25D366', display: 'flex', alignItems: 'center',
                }}>
                  <WaIcon size={17} />
                </span>
                <input
                  type="tel"
                  inputMode="tel"
                  value={data.whatsapp}
                  onChange={e => update('whatsapp', formatPhone(e.target.value))}
                  placeholder="(11) 99999-9999"
                  style={{
                    width: '100%', padding: '13px 14px 13px 42px',
                    borderRadius: 10, border: '1.5px solid var(--line)',
                    background: 'var(--bg)', color: 'var(--ink)',
                    fontSize: 15, outline: 'none', boxSizing: 'border-box',
                    transition: 'border-color 0.15s',
                  }}
                  onFocus={e => e.target.style.borderColor = '#25D366'}
                  onBlur={e => e.target.style.borderColor = 'var(--line)'}
                />
              </div>
              <div style={{ marginTop: 8, fontSize: 12, color: 'var(--muted)', lineHeight: 1.45 }}>
                Use um número que possa receber contatos comerciais, convites, eventos e oportunidades da Tessy.
              </div>
              <label style={{
                marginTop: 12,
                display: 'flex',
                alignItems: 'flex-start',
                gap: 9,
                fontSize: 12,
                lineHeight: 1.4,
                color: 'var(--ink-2)',
                cursor: 'pointer',
              }}>
                <input
                  type="checkbox"
                  checked={data.whatsappConnectionOnly}
                  onChange={e => update('whatsappConnectionOnly', e.target.checked)}
                  style={{ marginTop: 2, accentColor: 'var(--accent)' }}
                />
                <span>Mostrar WhatsApp apenas para empresas com conexão aprovada.</span>
              </label>
            </div>
          </div>
        )}

        {/* ── STEP 1: Empresa ── */}
        {step === 1 && data.role === 'empresa' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 28 }}>
            <label className="segment-field">Segmento médico da empresa<select value={data.specialty} onChange={e=>update('specialty', e.target.value)} required><option value="">Selecione</option>{SPECIALTIES.map(item=><option key={item}>{item}</option>)}</select><small>Representantes e publicações serão direcionados a este segmento.</small></label>
            <BigField
              label="Nome da empresa"
              type="text"
              value={data.company}
              onChange={v => update('company', v)}
              placeholder="Pharma Brasil"
              autoComplete="organization"
            />

            <div>
              <div style={{ fontSize: 14, fontWeight: 600, color: 'var(--ink-2)', marginBottom: 10 }}>
                WhatsApp de contato
              </div>
              <div style={{ position: 'relative' }}>
                <span style={{
                  position: 'absolute', left: 16, top: '50%', transform: 'translateY(-50%)',
                  color: '#25D366', display: 'flex', alignItems: 'center',
                }}>
                  <WaIcon size={18} />
                </span>
                <input
                  type="tel"
                  value={data.whatsapp}
                  onChange={e => update('whatsapp', formatPhone(e.target.value))}
                  placeholder="(11) 99999-9999"
                  style={{
                    width: '100%', padding: '18px 16px 18px 46px',
                    borderRadius: 8, border: '1.5px solid var(--line)',
                    background: '#fff', color: 'var(--ink)',
                    fontSize: 16, outline: 'none', boxSizing: 'border-box',
                    transition: 'border-color 0.15s',
                  }}
                  onFocus={e => e.target.style.borderColor = '#25D366'}
                  onBlur={e => e.target.style.borderColor = 'var(--line)'}
                />
              </div>
              <div style={{ marginTop: 8, fontSize: 12, color: 'var(--muted)', lineHeight: 1.5 }}>
                Médicos demonstram interesse. Você pede permissão para WhatsApp — o médico aprova antes da conversa.
              </div>
            </div>
          </div>
        )}

        {/* ── STEP 2: Credentials ── */}
        {step === 2 && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 28 }}>
            <BigField
              label="E-mail"
              type="email"
              value={data.email}
              onChange={v => update('email', v)}
              placeholder="voce@exemplo.com"
              autoComplete="email"
            />
            <BigField
              label="Senha"
              type="password"
              value={data.password}
              onChange={v => update('password', v)}
              placeholder="Mínimo 6 caracteres"
              autoComplete="new-password"
              hint={data.password.length > 0 && data.password.length < 6 ? 'Mínimo 6 caracteres' : undefined}
            />
            <label style={{
              display: 'flex',
              alignItems: 'flex-start',
              gap: 10,
              padding: '14px 14px',
              borderRadius: 10,
              border: `1.5px solid ${data.privacyAccepted ? 'var(--accent)' : 'var(--line)'}`,
              background: data.privacyAccepted ? 'var(--accent-soft)' : '#fff',
              cursor: 'pointer',
              fontSize: 13,
              lineHeight: 1.55,
              color: 'var(--ink-2)',
            }}>
              <input
                type="checkbox"
                checked={data.privacyAccepted}
                onChange={e => update('privacyAccepted', e.target.checked)}
                style={{ marginTop: 3, accentColor: 'var(--accent)', flexShrink: 0 }}
              />
              <span>
                Li e aceito a{' '}
                <Link to="/privacidade" target="_blank" rel="noopener noreferrer" style={{ color: 'var(--accent-ink)', fontWeight: 560 }}>
                  Política de Privacidade
                </Link>{' '}
                e os{' '}
                <Link to="/termos" target="_blank" rel="noopener noreferrer" style={{ color: 'var(--accent-ink)', fontWeight: 560 }}>
                  Termos de Uso
                </Link>
                . Autorizo o tratamento dos meus dados (nome, e-mail, CRM e WhatsApp) conforme descrito na política.
              </span>
            </label>
          </div>
        )}
      </main>

      {/* ── Sticky bottom CTA ── */}
      {step > 0 && !emailConfirmationSent && (
        <div style={{
          padding: '8px 24px 34px',
          background: 'transparent',
        }}>
          <div style={{ maxWidth: 420, margin: '0 auto', display: 'flex', flexDirection: 'column', gap: 8 }}>
            <button
              type="button"
              onClick={step < totalSteps - 1 ? next : submit}
              disabled={!ready}
              style={{
                width: '100%', padding: '14px 18px', borderRadius: 8, border: 'none',
                background: ready ? 'var(--accent-ink)' : '#EEF0F6',
                color: ready ? '#fff' : 'var(--muted)',
                fontSize: 16, fontWeight: 560,
                cursor: ready ? 'pointer' : 'not-allowed',
                boxShadow: ready ? '0 10px 24px rgba(52,57,73,0.18)' : 'none',
                transition: 'all 0.2s',
                WebkitTapHighlightColor: 'transparent',
              }}
            >
              {isLoading ? 'Criando sua conta...' : step < totalSteps - 1 ? 'Continuar' : 'Criar conta'}
            </button>
            {step === totalSteps - 1 && (
              <p style={{ textAlign: 'center', fontSize: 12, color: 'var(--muted)' }}>
                Já tem conta?{' '}
                <Link to="/entrar" style={{ color: 'var(--accent-ink)', fontWeight: 560, textDecoration: 'none' }}>Entrar</Link>
              </p>
            )}
          </div>
        </div>
      )}

      {/* ── Footer link on step 0 ── */}
      {step === 0 && (
        <div style={{ textAlign: 'center', padding: '0 24px 32px', marginTop: 'auto' }}>
          <p style={{ fontSize: 13, color: 'var(--ink-2)' }}>
            Já tem conta?{' '}
            <Link to="/entrar" style={{ color: 'var(--accent-ink)', fontWeight: 560, textDecoration: 'none' }}>Entrar</Link>
          </p>
        </div>
      )}
    </div>
  );
}

function BigField({ label, type = 'text', value, onChange, placeholder, autoComplete, hint }: {
  label: string; type?: string; value: string; onChange: (v: string) => void;
  placeholder?: string; autoComplete?: string; hint?: string;
}) {
  return (
    <div>
      <div style={{ fontSize: 14, fontWeight: 600, color: 'var(--ink-2)', marginBottom: 10 }}>
        {label}
      </div>
      <input
        required type={type} value={value} onChange={e => onChange(e.target.value)}
        placeholder={placeholder} autoComplete={autoComplete}
        style={{
          width: '100%', padding: '13px 14px', borderRadius: 8,
          border: '1.5px solid var(--line)', background: '#fff',
          color: 'var(--ink)', fontSize: 16, outline: 'none',
          transition: 'border-color 0.15s, box-shadow 0.15s', boxSizing: 'border-box',
        }}
        onFocus={e => {
          e.target.style.borderColor = 'var(--accent)';
          e.target.style.boxShadow = '0 0 0 3px rgba(74,168,255,0.10)';
        }}
        onBlur={e => {
          e.target.style.borderColor = 'rgba(26,27,46,0.12)';
          e.target.style.boxShadow = 'none';
        }}
      />
      {hint && (
        <div style={{ marginTop: 6, fontSize: 12, color: 'var(--danger)' }}>{hint}</div>
      )}
    </div>
  );
}

function formatPhone(raw: string) {
  const d = raw.replace(/\D/g, '').slice(0, 11);
  if (d.length <= 2) return d;
  if (d.length <= 7) return `(${d.slice(0, 2)}) ${d.slice(2)}`;
  if (d.length <= 10) return `(${d.slice(0, 2)}) ${d.slice(2, 6)}-${d.slice(6)}`;
  return `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}`;
}

function normalizePhone(raw: string) {
  const d = raw.replace(/\D/g, '');
  if (!d) return '';
  if (d.startsWith('55')) return d;
  return `55${d}`;
}
