/** Keep service failures distinct from rejected credentials. Never expose raw server errors. */
export function loginErrorMessage(error: { code?: string; status?: number; name?: string }): string {
  if (error.status === 429 || error.code === 'over_request_rate_limit') {
    return 'Muitas tentativas de acesso. Aguarde alguns minutos e tente novamente.';
  }
  if (error.name === 'AuthRetryableFetchError' || error.status === 0 || (error.status ?? 0) >= 500) {
    return 'O serviço de acesso está temporariamente indisponível. Tente novamente em alguns instantes.';
  }
  if (error.code === 'invalid_credentials') {
    return 'E-mail ou senha incorretos. Confira os dados ou use “Esqueci minha senha”.';
  }
  if (error.code === 'email_not_confirmed') {
    return 'Confirme seu e-mail pelo link enviado no cadastro antes de entrar.';
  }
  return 'Não foi possível entrar agora. Tente novamente em alguns instantes.';
}

export function registrationErrorMessage(error: {code?:string; status?:number; message?:string}): string {
  if (error.code === 'user_already_exists' || error.code === 'email_exists' || /already registered/i.test(error.message ?? '')) {
    return 'Este e-mail já está cadastrado. Entre na sua conta ou recupere a senha.';
  }
  if (error.code === 'weak_password') return 'Escolha uma senha mais forte, com letras, números e símbolos.';
  if (error.status === 429) return 'Muitas tentativas. Aguarde alguns minutos antes de tentar de novo.';
  if (error.code === 'email_address_invalid') return 'Confira o endereço de e-mail.';
  return 'Não foi possível concluir o cadastro. Confira os dados e tente novamente.';
}
