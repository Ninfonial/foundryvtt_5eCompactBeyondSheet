// SPDX-FileCopyrightText: 2024 Andrew Krigline & Cameron East
//
// SPDX-License-Identifier: MIT

import { MODULE_ID, SETTINGS } from './constants.mjs';
import { defineSheetClass } from './compact-beyond-5e-sheet.mjs';

Hooks.once('init', () => {
  console.log(`${MODULE_ID} | Initializing`);

  game.settings.register(MODULE_ID, SETTINGS.actionsSpells, {
    name: 'CB5ES.settings.actionsSpells.Label',
    hint: 'CB5ES.settings.actionsSpells.Hint',
    scope: 'client',
    config: true,
    type: String,
    default: 'prepared',
    choices: {
      none: 'CB5ES.settings.actionsSpells.none',
      cantrips: 'CB5ES.settings.actionsSpells.cantrips',
      prepared: 'CB5ES.settings.actionsSpells.prepared',
    },
    onChange: () => {
      for (const app of foundry.applications.instances.values()) {
        if (app.constructor.name === 'CompactBeyond5eSheet' && app.rendered) app.render();
      }
    },
  });

  if (game.system.id !== 'dnd5e') return;

  const CompactBeyond5eSheet = defineSheetClass();
  foundry.applications.apps.DocumentSheetConfig.registerSheet(Actor, 'dnd5e', CompactBeyond5eSheet, {
    types: ['character'],
    makeDefault: false,
    label: 'CB5ES.SheetLabel',
  });

  foundry.applications.handlebars.loadTemplates([
    `modules/${MODULE_ID}/templates/header.hbs`,
    `modules/${MODULE_ID}/templates/ability-scores.hbs`,
    `modules/${MODULE_ID}/templates/sidebar.hbs`,
    `modules/${MODULE_ID}/templates/tabs-nav.hbs`,
    `modules/${MODULE_ID}/templates/tabs/actions.hbs`,
  ]);
});
