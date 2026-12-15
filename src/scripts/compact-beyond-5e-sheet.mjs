// SPDX-FileCopyrightText: 2024 Andrew Krigline & Cameron East
//
// SPDX-License-Identifier: MIT

import { MODULE_ID, SETTINGS } from './constants.mjs';

const TEMPLATES = `modules/${MODULE_ID}/templates`;
const DND5E_TABS = 'systems/dnd5e/templates/actors/tabs';
const DND5E_INVENTORY = [
  'systems/dnd5e/templates/inventory/inventory.hbs',
  'systems/dnd5e/templates/inventory/activity.hbs',
];

/**
 * Build the sheet class lazily, because the dnd5e sheet classes only exist once the system has loaded.
 * @returns {typeof dnd5e.applications.actor.CharacterActorSheet}
 */
export function defineSheetClass() {
  const CharacterActorSheet = dnd5e.applications.actor.CharacterActorSheet;

  /**
   * A compact, D&D Beyond-style character sheet built on top of the dnd5e (v2) character sheet.
   * The class name is kept identical to the old sheet so that actors already using it keep their sheet choice.
   */
  class CompactBeyond5eSheet extends CharacterActorSheet {
    /** @override */
    static DEFAULT_OPTIONS = {
      classes: ['cb5es'],
      position: {
        width: 860,
        height: 900,
      },
    };

    /** @override */
    static PARTS = {
      header: {
        template: `${TEMPLATES}/header.hbs`,
      },
      abilityScores: {
        template: `${TEMPLATES}/ability-scores.hbs`,
      },
      sidebar: {
        container: { classes: ['main-content'], id: 'main' },
        template: `${TEMPLATES}/sidebar.hbs`,
        scrollable: [''],
      },
      tabs: {
        container: { classes: ['main-content'], id: 'main' },
        template: `${TEMPLATES}/tabs-nav.hbs`,
      },
      actions: {
        container: { classes: ['tab-body'], id: 'tabs' },
        template: `${TEMPLATES}/tabs/actions.hbs`,
        templates: [...DND5E_INVENTORY],
        scrollable: [''],
      },
      spells: {
        container: { classes: ['tab-body'], id: 'tabs' },
        template: `${DND5E_TABS}/creature-spells.hbs`,
        templates: [...DND5E_INVENTORY],
        scrollable: [''],
      },
      inventory: {
        container: { classes: ['tab-body'], id: 'tabs' },
        template: `${DND5E_TABS}/character-inventory.hbs`,
        templates: [
          ...DND5E_INVENTORY,
          'systems/dnd5e/templates/inventory/encumbrance.hbs',
          'systems/dnd5e/templates/inventory/containers.hbs',
        ],
        scrollable: [''],
      },
      features: {
        container: { classes: ['tab-body'], id: 'tabs' },
        template: `${DND5E_TABS}/character-features.hbs`,
        templates: [...DND5E_INVENTORY],
        scrollable: [''],
      },
      effects: {
        container: { classes: ['tab-body'], id: 'tabs' },
        template: `${DND5E_TABS}/actor-effects.hbs`,
        scrollable: [''],
      },
      biography: {
        container: { classes: ['tab-body'], id: 'tabs' },
        template: `${DND5E_TABS}/character-biography.hbs`,
        scrollable: [''],
      },
      bastion: {
        container: { classes: ['tab-body'], id: 'tabs' },
        template: `${DND5E_TABS}/character-bastion.hbs`,
        scrollable: [''],
      },
      specialTraits: {
        classes: ['flexcol'],
        container: { classes: ['tab-body'], id: 'tabs' },
        template: `${DND5E_TABS}/creature-special-traits.hbs`,
        scrollable: [''],
      },
      warnings: {
        template: 'systems/dnd5e/templates/shared/sheet-warnings-dialog.hbs',
      },
    };

    /** @override */
    static TABS = [
      { tab: 'actions', label: 'DND5E.ActionPl', icon: 'fas fa-fist-raised' },
      { tab: 'spells', label: 'TYPES.Item.spellPl', icon: 'fas fa-book' },
      { tab: 'inventory', label: 'DND5E.Inventory', icon: 'fas fa-backpack' },
      { tab: 'features', label: 'DND5E.Features', icon: 'fas fa-list' },
      { tab: 'effects', label: 'DND5E.EFFECT.Tab', icon: 'fas fa-bolt' },
      { tab: 'biography', label: 'DND5E.Biography', icon: 'fas fa-feather' },
      {
        tab: 'bastion',
        label: 'DND5E.Bastion.Label',
        icon: 'fas fa-chess-rook',
        condition: (actor) => CharacterActorSheet.hasBastion?.(actor) ?? false,
      },
      { tab: 'specialTraits', label: 'DND5E.SpecialTraits', icon: 'fas fa-star' },
    ];

    /** @override */
    tabGroups = {
      primary: 'actions',
    };

    /* -------------------------------------------- */
    /*  Initialization                              */
    /* -------------------------------------------- */

    /**
     * The dnd5e character sheet uses a vertical tab strip on the right edge of the window. This sheet
     * uses horizontal tabs inside the body instead, so drop the class that styles the vertical strip.
     * @inheritDoc
     */
    _initializeApplicationOptions(options) {
      options = super._initializeApplicationOptions(options);
      options.classes = options.classes.filter((c) => c !== 'vertical-tabs');
      return options;
    }

    /* -------------------------------------------- */
    /*  Rendering                                   */
    /* -------------------------------------------- */

    /** @inheritDoc */
    async _prepareContext(options) {
      const context = await super._prepareContext(options);
      context.cb5es = { moduleId: MODULE_ID };
      return context;
    }

    /** @inheritDoc */
    async _preparePartContext(partId, context, options) {
      context = await super._preparePartContext(partId, context, options);
      switch (partId) {
        case 'header':
          return this._cb5esPrepareHeader(context, options);
        case 'abilityScores':
          return this._cb5esPrepareAbilities(context, options);
        case 'sidebar':
          return this._cb5esPrepareSidebar(context, options);
        case 'actions':
          return this._cb5esPrepareActions(context, options);
        default:
          return context;
      }
    }

    /**
     * Header: name, classes, species, background, XP, rests, AC, hit points and death saves.
     * The dnd5e header preparation already ran; add the bits the dnd5e sidebar normally prepares.
     * @param {object} context
     * @param {object} options
     * @returns {Promise<object>}
     * @protected
     */
    async _cb5esPrepareHeader(context, options) {
      if (this.actor.limited) return context;
      context = await this._prepareSidebarContext(context, options);
      const { details } = this.actor.system;
      context.cb5es.species = details.race?.name ?? (typeof details.race === 'string' ? details.race : '');
      context.cb5es.background =
        details.background?.name ?? (typeof details.background === 'string' ? details.background : '');
      context.cb5es.dying = (this.actor.system.attributes.hp.value ?? 0) <= 0;
      return context;
    }

    /**
     * Ability scores row: six abilities (with saves) plus initiative, speed and proficiency.
     * @param {object} context
     * @param {object} options
     * @returns {Promise<object>}
     * @protected
     */
    async _cb5esPrepareAbilities(context, options) {
      const proficiencyClasses = this.constructor.PROFICIENCY_CLASSES;
      context.cb5es.abilities = this._prepareAbilities(context).map((ability) => ({
        ...ability,
        saveClass: proficiencyClasses[context.editable ? ability.source?.proficient ?? 0 : ability.proficient ?? 0],
      }));

      // Fastest movement type, same logic as the dnd5e sidebar.
      const { attributes } = this.actor.system;
      context.cb5es.speed = Object.entries(CONFIG.DND5E.movementTypes).reduce(
        (obj, [k, { hidden, label }]) => {
          if (hidden) return obj;
          const value = attributes.movement.speeds?.[k] ?? attributes.movement[k];
          if (value > obj.value) Object.assign(obj, { label, value });
          return obj;
        },
        { label: CONFIG.DND5E.movementTypes.walk?.label, value: 0 }
      );
      context.cb5es.speed.units =
        CONFIG.DND5E.movementUnits?.[attributes.movement.units]?.abbreviation ?? attributes.movement.units ?? '';
      return context;
    }

    /**
     * Sidebar: skills, tools, senses, and proficiency/resistance pills.
     * Reuses the preparation from the dnd5e "Details" tab.
     * @param {object} context
     * @param {object} options
     * @returns {Promise<object>}
     * @protected
     */
    async _cb5esPrepareSidebar(context, options) {
      context = await this._prepareDetailsContext(context, options);
      return context;
    }

    /**
     * Actions tab: everything the character can do, grouped by activation type like D&D Beyond.
     * @param {object} context
     * @param {object} options
     * @returns {Promise<object>}
     * @protected
     */
    async _cb5esPrepareActions(context, options) {
      const Inventory = customElements.get(this.options.elements.inventory);
      const columns = Inventory.mapColumns([
        'range',
        'roll',
        'formula',
        { id: 'uses', order: 650, priority: 300 },
        'controls',
      ]);
      const sections = {
        action: { id: 'action', label: 'DND5E.ActionPl', order: 100, items: [] },
        bonus: { id: 'bonus', label: 'CB5ES.Actions.Bonus', order: 200, items: [] },
        reaction: { id: 'reaction', label: 'DND5E.ReactionPl', order: 300, items: [] },
        other: { id: 'other', label: 'CB5ES.Actions.Other', order: 400, items: [] },
      };

      const items = (context.items ?? [])
        .filter((item) => this._isItemVisible(item) && this._cb5esShowInActions(item))
        .sort((a, b) => (a.sort ?? 0) - (b.sort ?? 0));

      for (const item of items) {
        const types = new Set(
          (item.system.activities ?? [])
            .filter((a) => !a.isHidden)
            .map((a) => a.activation?.type)
            .filter((t) => t && t !== 'none')
        );
        if (!types.size) continue;
        let placed = false;
        for (const key of ['action', 'bonus', 'reaction']) {
          if (types.has(key)) {
            sections[key].items.push(item);
            placed = true;
          }
        }
        if (!placed) sections.other.items.push(item);
      }

      context.cb5es.actionSections = Inventory.prepareSections(
        Object.values(sections)
          .filter((s) => s.items.length)
          .map((s) => ({ ...s, columns: foundry.utils.deepClone(columns), minWidth: 220 }))
      );
      return context;
    }

    /**
     * Should an item appear in the Actions tab?
     * @param {Item5e} item
     * @returns {boolean}
     * @protected
     */
    _cb5esShowInActions(item) {
      if (!item.system.activities?.size) return false;
      if (['class', 'subclass', 'race', 'background', 'container'].includes(item.type)) return false;

      if (item.type === 'spell') {
        const mode = game.settings.get(MODULE_ID, SETTINGS.actionsSpells);
        if (mode === 'none') return false;
        if (item.system.level === 0) return true;
        if (mode === 'cantrips') return false;
        // Spells that do not need preparing (innate, at will, pact, etc.) always count as available.
        if (!item.system.canPrepare) return true;
        return (item.system.prepared ?? 0) > 0;
      }

      // Consumables are shown whether or not they are equipped.
      if (item.type === 'consumable') return true;

      // Other gear only when equipped.
      if ('equipped' in item.system) return !!item.system.equipped;
      return true;
    }

    /* -------------------------------------------- */
    /*  Life-Cycle                                  */
    /* -------------------------------------------- */

    /** @inheritDoc */
    async _onFirstRender(context, options) {
      await super._onFirstRender(context, options);

      // dnd5e moves the tab bodies into .main-content. Wrap the tab nav and the tab bodies together so
      // they sit side by side with the skills sidebar.
      const mainContent = this.element.querySelector('.main-content');
      const nav = this.element.querySelector('[data-application-part="tabs"]');
      const tabBody = this.element.querySelector('.tab-body');
      if (mainContent && nav && tabBody) {
        const area = document.createElement('div');
        area.classList.add('cb5es-tab-area');
        mainContent.append(area);
        area.append(nav, tabBody);
      }
    }

    /** @inheritDoc */
    async _onRender(context, options) {
      await super._onRender(context, options);
      // The dnd5e sheet can remember a collapsed sidebar per tab. This sheet has no collapsible sidebar.
      this.element.classList.remove('sidebar-collapsed');
    }

    /**
     * This sheet has no collapsible sidebar; ignore dnd5e's attempts to collapse it.
     * @override
     */
    _toggleSidebar() {
      this.element?.classList.remove('sidebar-collapsed');
      return false;
    }

    /**
     * The Actions tab has no single item type to create.
     * @inheritDoc
     */
    _addDocumentItemTypes(tab) {
      if (tab === 'actions') return ['weapon', 'feat', 'consumable', 'spell'];
      return super._addDocumentItemTypes(tab);
    }

    /**
     * The death-saves tray of the dnd5e sidebar does not exist here; death saves are shown in the header.
     * @override
     */
    _toggleDeathTray() {}
  }

  return CompactBeyond5eSheet;
}
