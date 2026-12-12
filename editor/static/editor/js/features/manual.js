import { ManualViewer } from '../ui/manual.js';

export function install(app) {
  const manual = new ManualViewer({ version: app.version });
  app.commands.manual = { label: 'Manual técnico (PDF)', shortcut: 'F1', fn: () => manual.show() };
  app.addMenuItems('Ajuda', ['manual'], 'shortcuts');
  app.addMenu('Manual', 'manual');
  app.addShortcut({ key: 'f1', run: () => manual.show() });
  app.manual = manual;
}
