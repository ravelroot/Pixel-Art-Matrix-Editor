import { el } from './util.js';
import { icon } from './icons.js';
import { MANUAL_FILE, MANUAL_ONLINE, manualSources, viewerUrl, isOnline } from '../core/manual.js';

const WAIT_LIMIT = 20000;

const NOTICES = {
  semLeitor: {
    title: 'Este navegador não mostra PDF dentro do Crivo',
    body: 'Abra o manual numa aba nova para ler, baixar ou imprimir.',
  },
  indisponivel: {
    title: 'Não foi possível abrir o manual',
    body: `O arquivo ${MANUAL_FILE} não está ao lado do Crivo e a versão online não respondeu. Confira a conexão e tente de novo.`,
  },
};

export class ManualViewer {
  constructor({ version, pageUrl = location.href }) {
    this.version = version;
    this.sources = manualSources(pageUrl);
    this.index = 0;
    this.timer = 0;
    this.dialog = null;
  }

  get isOpen() {
    return Boolean(this.dialog?.open);
  }

  get source() {
    return this.sources[this.index];
  }

  show() {
    if (!this.dialog) this.build();
    if (!this.dialog.open) this.dialog.showModal();
    this.closeButton.focus();
  }

  close() {
    if (this.dialog?.open) this.dialog.close();
  }

  build() {
    this.chip = el('span', { class: 'manual-selo', hidden: true, title: `Lido de ${MANUAL_ONLINE}` }, 'Versão online');
    this.closeButton = el('button', { type: 'button', class: 'icon-button close', title: 'Fechar o manual (Esc)', 'aria-label': 'Fechar o manual', onclick: () => this.close() }, '×');
    this.sheet = el('div', { class: 'manual-folha' });
    this.dialog = el(
      'dialog',
      { class: 'manual', 'aria-labelledby': 'manual-titulo' },
      el(
        'header',
        { class: 'manual-topo' },
        el(
          'div',
          { class: 'manual-marca' },
          el('span', { class: 'manual-ico', html: icon('manual', 20) }),
          el('div', { class: 'manual-titulo' }, el('h2', { id: 'manual-titulo' }, 'Manual técnico'), el('span', { class: 'manual-sub' }, `Crivo ${this.version} · ${MANUAL_FILE}`)),
        ),
        el('div', { class: 'manual-acoes' }, this.chip, el('kbd', { class: 'manual-tecla' }, 'Esc'), this.closeButton),
      ),
      el('div', { class: 'manual-palco' }, this.sheet),
    );
    document.body.append(this.dialog);
    if (navigator.pdfViewerEnabled === false) this.notice('semLeitor');
    else this.load(0);
  }

  load(index) {
    clearTimeout(this.timer);
    this.index = index;
    this.chip.hidden = !isOnline(this.source);
    const pdf = el('object', { class: 'manual-pdf', type: 'application/pdf', 'aria-label': 'Manual técnico do Crivo em PDF' }, this.noticeBox('semLeitor'));
    pdf.setAttribute('data', viewerUrl(this.source));
    pdf.addEventListener('load', () => this.ready(), { once: true });
    pdf.addEventListener('error', () => this.fail(), { once: true });
    this.loader = el(
      'div',
      { class: 'manual-aviso manual-carregando', role: 'status' },
      el('span', { class: 'manual-pixels', 'aria-hidden': 'true' }, el('i'), el('i'), el('i')),
      el('p', {}, isOnline(this.source) ? 'Abrindo a versão online do manual…' : 'Abrindo o manual…'),
    );
    this.sheet.replaceChildren(pdf, this.loader);
    this.timer = setTimeout(() => this.ready(), WAIT_LIMIT);
  }

  ready() {
    clearTimeout(this.timer);
    this.loader?.remove();
    this.loader = null;
  }

  fail() {
    clearTimeout(this.timer);
    if (this.index + 1 < this.sources.length) this.load(this.index + 1);
    else this.notice('indisponivel');
  }

  notice(kind) {
    clearTimeout(this.timer);
    this.loader = null;
    this.chip.hidden = true;
    this.sheet.replaceChildren(this.noticeBox(kind));
  }

  noticeBox(kind) {
    const { title, body } = NOTICES[kind];
    const action =
      kind === 'indisponivel'
        ? el('button', { type: 'button', class: 'button primary', onclick: () => this.load(0) }, 'Tentar de novo')
        : el('a', { class: 'button primary', href: this.sources[this.sources.length - 1], target: '_blank', rel: 'noopener' }, 'Abrir o manual');
    return el('div', { class: 'manual-aviso', role: kind === 'indisponivel' ? 'alert' : null }, el('span', { class: 'manual-aviso-ico', html: icon('manual', 44) }), el('h3', {}, title), el('p', {}, body), action);
  }
}
