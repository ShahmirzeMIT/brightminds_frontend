/**
 * Facts about the school shown on the public website. Edit them here; nothing else needs to change.
 * An empty string hides that line (e.g. no WhatsApp number → no WhatsApp row and no WhatsApp button).
 * TODO(client): fill in the real contact details and confirm the age ranges.
 */
interface SiteConfig {
  phone: string; whatsapp: string; email: string; address: string; instagram: string; facebook: string;
  ages: { mental: string; memory: string };
}

export const SITE: SiteConfig = {
  phone: '',          // e.g. '+994 50 000 00 00'
  whatsapp: '',       // digits only with country code, e.g. '994500000000'
  email: '',          // e.g. 'info@brightminds.az'
  address: '',        // e.g. 'Bakı, ... küç. 10'
  instagram: '',      // full URL, e.g. 'https://instagram.com/brightminds'
  facebook: '',       // full URL
  /** Age ranges shown on the programme cards. */
  ages: { mental: '5–12', memory: '6–14' },
};

export const hasContactDetails = () => !!(SITE.phone || SITE.whatsapp || SITE.email || SITE.address);
