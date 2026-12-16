import { WhatsappLogo } from '@phosphor-icons/react';
import { representativeLeadInput } from '../lib/commercialConnect';
import { buildWhatsappLink } from '../lib/uiHelpers';
import type { RepresentativeProfile } from '../lib/representatives';
import InterestActions from './InterestActions';

export default function RepresentativeWhatsapp({ rep }: { rep: RepresentativeProfile }) {
  const href = buildWhatsappLink(rep.whatsapp, `Olá, ${rep.repLabel}! Encontrei seu contato na Tessy e gostaria de saber mais.`);
  return <div style={{width:'100%'}}>
    {href && <a className="doctor-whatsapp" href={href} target="_blank" rel="noopener noreferrer"
      aria-label={`Falar com ${rep.repLabel} no WhatsApp`}><WhatsappLogo size={21} weight="fill" aria-hidden="true" /> Abrir WhatsApp</a>}
    <InterestActions key={rep.id} input={representativeLeadInput(rep.companyId,rep.companyName,rep.registered?{id:rep.id,name:rep.repLabel}:undefined)}/>
  </div>;
}
