import React, { useEffect, useState } from 'react';
import {
  BookOpen,
  Check,
  ChevronDown,
  ChevronUp,
  ExternalLink,
  EyeOff,
  FileText,
  Filter,
  Gamepad2,
  GraduationCap,
  PlayCircle,
  Plus,
  Search,
  Shield,
  Sparkles,
  Trash2,
  Trophy,
  X,
} from 'lucide-react';
import {
  CURRICULUM_BLOCKS,
  getBlockStats,
  getModuleStats,
} from '../data/curriculum.js';
import { normalizeResourceUrl } from '../lib/storage.js';
import { CodeText, HudCard, SegmentedBar } from './HudPrimitives.jsx';
import { TechIconBadge } from './TechIconBadge.jsx';

const RESOURCE_TYPE_META = {
  docs: {
    Icon: BookOpen,
    label: 'DOCS',
    badgeClass: 'border-[#00F0FF]/35 bg-[#00F0FF]/10 text-[#9BF8FF]',
    iconClass: 'text-[#00F0FF]',
  },
  interactive: {
    Icon: Gamepad2,
    label: 'INTERACTIVE',
    badgeClass: 'border-[#00F0FF]/45 bg-[#00F0FF]/15 text-[#7CF7FF]',
    iconClass: 'text-[#00F0FF]',
  },
  course: {
    Icon: GraduationCap,
    label: 'COURSE',
    badgeClass: 'border-[#A855F7]/45 bg-[#A855F7]/15 text-[#E2C6FF]',
    iconClass: 'text-[#C084FC]',
  },
  video: {
    Icon: PlayCircle,
    label: 'VIDEO',
    badgeClass: 'border-[#A855F7]/50 bg-[#A855F7]/20 text-[#E8D0FF]',
    iconClass: 'text-[#C084FC]',
  },
};

function isYouTubeUrl(rawUrl) {
  return /(youtube\.com|youtu\.be)/i.test(rawUrl || '');
}

const EMPTY_FORM = {
  title: '',
  url: '',
  type: 'docs',
  lang: 'ES',
  error: '',
};

export function RoadmapView({
  selectedBlockId,
  onSelectBlock,
  completedItems,
  notes,
  customResources = {},
  onToggleItem,
  onUpdateNote,
  onAddCustomResource,
  onDeleteCustomResource,
  onUiClick,
  focusTarget,
  onClearFocusTarget,
}) {
  const [expandedModules, setExpandedModules] = useState(() => ({
    'mod-1.1': true,
    'mod-1.2': true,
  }));
  const [openResources, setOpenResources] = useState({});
  const [openNotes, setOpenNotes] = useState({});
  const [addingResourceFor, setAddingResourceFor] = useState(null);
  const [resourceForm, setResourceForm] = useState(EMPTY_FORM);
  const [onlyPending, setOnlyPending] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [justCheckedId, setJustCheckedId] = useState(null);
  const [highlightedId, setHighlightedId] = useState(null);

  const normalizedQuery = searchQuery.trim().toLowerCase();
  const isSearching = normalizedQuery.length > 0;

  // Al saltar desde "Continuar donde dejé", expandir módulo, hacer scroll y resaltar
  useEffect(() => {
    if (!focusTarget) return;
    setExpandedModules((prev) => ({
      ...prev,
      [focusTarget.moduleId]: true,
    }));
    setOnlyPending(false);
    setHighlightedId(focusTarget.itemId);

    const scrollTimer = window.setTimeout(() => {
      const el = document.getElementById(`roadmap-item-${focusTarget.itemId}`);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
    }, 140);

    const clearTimer = window.setTimeout(() => {
      setHighlightedId(null);
      if (typeof onClearFocusTarget === 'function') {
        onClearFocusTarget();
      }
    }, 3200);

    return () => {
      window.clearTimeout(scrollTimer);
      window.clearTimeout(clearTimer);
    };
  }, [focusTarget, onClearFocusTarget]);

  const handleToggleItem = (itemId, isBoss = false) => {
    const completedNow = onToggleItem(itemId, isBoss);
    if (completedNow) {
      setJustCheckedId(itemId);
      window.setTimeout(() => {
        setJustCheckedId((curr) => (curr === itemId ? null : curr));
      }, 400);
    }
  };

  const toggleModule = (moduleId) => {
    if (typeof onUiClick === 'function') onUiClick();
    setExpandedModules((prev) => ({
      ...prev,
      [moduleId]: !prev[moduleId],
    }));
  };

  const toggleNotesDrawer = (moduleId) => {
    if (typeof onUiClick === 'function') onUiClick();
    setOpenNotes((prev) => ({
      ...prev,
      [moduleId]: !prev[moduleId],
    }));
  };

  const toggleResourcesDrawer = (moduleId) => {
    if (typeof onUiClick === 'function') onUiClick();
    setOpenResources((prev) => {
      const nextOpen = !prev[moduleId];
      if (!nextOpen && addingResourceFor === moduleId) {
        setAddingResourceFor(null);
        setResourceForm(EMPTY_FORM);
      }
      return {
        ...prev,
        [moduleId]: nextOpen,
      };
    });
  };

  const openAddResourceForm = (moduleId) => {
    setOpenResources((prev) => ({ ...prev, [moduleId]: true }));
    setAddingResourceFor(moduleId);
    setResourceForm(EMPTY_FORM);
  };

  const cancelAddResourceForm = () => {
    setAddingResourceFor(null);
    setResourceForm(EMPTY_FORM);
  };

  const handleResourceUrlChange = (value) => {
    setResourceForm((prev) => ({
      ...prev,
      url: value,
      error: '',
      type: isYouTubeUrl(value) ? 'video' : prev.type,
    }));
  };

  const handleSubmitCustomResource = (e, moduleId) => {
    e.preventDefault();
    const cleanTitle = resourceForm.title.trim();
    const cleanUrl = normalizeResourceUrl(resourceForm.url);

    if (!cleanTitle) {
      setResourceForm((prev) => ({ ...prev, error: 'Escribe un título para el recurso.' }));
      return;
    }
    if (!cleanUrl) {
      setResourceForm((prev) => ({
        ...prev,
        error: 'Ingresa una URL válida (ej: https://youtu.be/... o ejemplo.com).',
      }));
      return;
    }

    if (typeof onAddCustomResource === 'function') {
      const res = onAddCustomResource(moduleId, {
        title: cleanTitle,
        url: cleanUrl,
        type: resourceForm.type,
        lang: resourceForm.lang,
      });
      if (res && res.ok === false) {
        setResourceForm((prev) => ({ ...prev, error: res.error || 'No se pudo guardar el link.' }));
        return;
      }
    }

    setAddingResourceFor(null);
    setResourceForm(EMPTY_FORM);
  };

  const visibleBlocks =
    isSearching || selectedBlockId === 'all'
      ? CURRICULUM_BLOCKS
      : CURRICULUM_BLOCKS.filter((b) => b.id === selectedBlockId);

  const moduleMatchesQuery = (mod) => {
    if (!isSearching) return true;
    if (
      mod.code.toLowerCase().includes(normalizedQuery) ||
      mod.title.toLowerCase().includes(normalizedQuery) ||
      mod.boss.text.toLowerCase().includes(normalizedQuery)
    ) {
      return true;
    }
    if (mod.items.some((it) => it.text.toLowerCase().includes(normalizedQuery))) {
      return true;
    }
    const allRes = [
      ...(Array.isArray(mod.resources) ? mod.resources : []),
      ...(Array.isArray(customResources[mod.id]) ? customResources[mod.id] : []),
    ];
    return allRes.some((r) => r.title.toLowerCase().includes(normalizedQuery));
  };

  const totalMatchingModules = isSearching
    ? CURRICULUM_BLOCKS.reduce(
        (acc, b) => acc + b.modules.filter((m) => moduleMatchesQuery(m)).length,
        0,
      )
    : null;

  const expandAllVisible = () => {
    const next = { ...expandedModules };
    for (const block of visibleBlocks) {
      for (const mod of block.modules) {
        next[mod.id] = true;
      }
    }
    setExpandedModules(next);
  };

  const collapseAllVisible = () => {
    const next = { ...expandedModules };
    for (const block of visibleBlocks) {
      for (const mod of block.modules) {
        next[mod.id] = false;
      }
    }
    setExpandedModules(next);
  };

  return (
    <div className="space-y-6 animate-hud-fade-up">
      {/* Encabezado */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="font-mono text-[11px] uppercase tracking-[0.2em] text-[#00F0FF]">
            ROADMAP_EXEC // CHECKLIST TÁCTIL
          </div>
          <h1 className="mt-1 text-2xl sm:text-3xl font-bold tracking-tight text-white">
            Mapa de Ruta Interactivo
          </h1>
        </div>

        {/* Controles rápidos */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => {
              if (typeof onUiClick === 'function') onUiClick();
              setOnlyPending((v) => !v);
            }}
            className={`hud-chamfer-xs inline-flex min-h-[40px] items-center gap-1.5 border px-3 py-1.5 font-mono text-[11px] uppercase tracking-[0.1em] transition ${
              onlyPending
                ? 'border-[#00F0FF]/60 bg-[#00F0FF]/15 text-[#9BF8FF]'
                : 'border-white/15 bg-[#0F1726]/70 text-slate-300 hover:border-[#00F0FF]/35'
            }`}
          >
            <Filter className="h-3.5 w-3.5" />
            <span>{onlyPending ? 'Solo pendientes' : 'Ver todos'}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              if (typeof onUiClick === 'function') onUiClick();
              expandAllVisible();
            }}
            className="hud-chamfer-xs min-h-[40px] border border-white/10 bg-[#0F1726]/70 px-3 py-1.5 font-mono text-[11px] uppercase tracking-[0.1em] text-slate-300 transition hover:border-[#00F0FF]/35 hover:text-white"
          >
            Expandir
          </button>
          <button
            type="button"
            onClick={() => {
              if (typeof onUiClick === 'function') onUiClick();
              collapseAllVisible();
            }}
            className="hud-chamfer-xs min-h-[40px] border border-white/10 bg-[#0F1726]/70 px-3 py-1.5 font-mono text-[11px] uppercase tracking-[0.1em] text-slate-300 transition hover:border-[#00F0FF]/35 hover:text-white"
          >
            Contraer
          </button>
        </div>
      </div>

      {/* Buscador rápido HUD */}
      <div className="relative">
        <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#00F0FF]/70" />
        <input
          id="roadmap-search"
          name="roadmap-search"
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Buscar tema o comando..."
          aria-label="Buscar en el mapa de ruta"
          className="hud-chamfer-sm min-h-[44px] w-full border border-[#00F0FF]/25 bg-[#0F1726]/70 backdrop-blur-[8px] pl-10 pr-10 font-mono text-base sm:text-sm text-slate-100 placeholder:text-slate-500 focus:border-[#00F0FF]/70 focus:outline-none focus:ring-1 focus:ring-[#00F0FF]/40"
        />
        {isSearching && (
          <button
            type="button"
            onClick={() => setSearchQuery('')}
            aria-label="Limpiar búsqueda"
            className="absolute right-2.5 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-sm text-slate-400 transition hover:bg-white/10 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>

      {/* Tabs / Filtros superiores por Bloque (grilla pareja 2x2 en móvil) */}
      <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap sm:items-center pb-1">
        {CURRICULUM_BLOCKS.map((block) => {
          const stats = getBlockStats(block, completedItems);
          const isActive = selectedBlockId === block.id;
          return (
            <button
              key={block.id}
              type="button"
              onClick={() => {
                if (typeof onUiClick === 'function') onUiClick();
                onSelectBlock(block.id);
              }}
              className={`hud-chamfer-sm min-h-[44px] w-full sm:w-auto border px-3.5 py-2 font-mono text-xs transition-all flex items-center justify-between sm:justify-center gap-2 backdrop-blur-[8px] ${
                isActive
                  ? 'border-[#A855F7]/75 bg-gradient-to-r from-[#A855F7]/30 to-[#00F0FF]/15 text-white shadow-glow-violet'
                  : 'border-[#00F0FF]/20 bg-[#0F1726]/70 text-slate-300 hover:border-[#00F0FF]/45 hover:text-white'
              }`}
            >
              <span className="font-bold">{block.code}</span>
              <span
                className={`rounded-sm px-1.5 py-0.5 text-[10px] ${
                  isActive
                    ? 'bg-[#00F0FF]/20 text-[#9BF8FF]'
                    : 'bg-white/5 text-slate-400'
                }`}
              >
                {stats.percent}%
              </span>
            </button>
          );
        })}

        <button
          type="button"
          onClick={() => {
            if (typeof onUiClick === 'function') onUiClick();
            onSelectBlock('all');
          }}
          className={`hud-chamfer-sm min-h-[44px] w-full sm:w-auto border px-3.5 py-2 font-mono text-xs font-bold transition-all backdrop-blur-[8px] ${
            selectedBlockId === 'all'
              ? 'border-[#00F0FF]/70 bg-[#00F0FF]/20 text-white shadow-glow-cyan'
              : 'border-white/15 bg-[#0F1726]/70 text-slate-300 hover:border-[#00F0FF]/40 hover:text-white'
          }`}
        >
          TODOS
        </button>
      </div>

      {/* Listado de Bloques y Módulos */}
      <div className="space-y-8">
        {visibleBlocks.map((block) => {
          const blockStats = getBlockStats(block, completedItems);
          const accent =
            block.accent === 'violet'
              ? 'violet'
              : block.accent === 'coral'
                ? 'coral'
                : 'cyan';
          const accentText =
            accent === 'violet'
              ? 'text-[#C084FC]'
              : accent === 'coral'
                ? 'text-[#FF8787]'
                : 'text-[#00F0FF]';

          const matchingModules = isSearching
            ? block.modules.filter((mod) => moduleMatchesQuery(mod))
            : block.modules;

          if (isSearching && matchingModules.length === 0) {
            return null;
          }

          return (
            <section key={block.id} className="space-y-4">
              {/* Cabecera del Bloque */}
              <div className="hud-chamfer-sm border border-[#00F0FF]/20 bg-[#0F1726]/70 backdrop-blur-[8px] p-4 sm:p-5">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <div className="flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.16em]">
                      <span className={`font-bold ${accentText}`}>{block.code}</span>
                      <span className="text-slate-600">//</span>
                      <span className="text-slate-400">{block.subtitle}</span>
                    </div>
                    <h2 className="mt-1 text-lg sm:text-xl font-bold text-white">
                      {block.title}
                    </h2>
                  </div>
                  <div className="flex items-baseline gap-3 font-mono sm:text-right">
                    <span className={`text-2xl font-bold ${accentText}`}>
                      {blockStats.percent}%
                    </span>
                    <span className="text-xs text-slate-400">
                      {blockStats.completed}/{blockStats.total} completados
                    </span>
                  </div>
                </div>
                <div className="mt-3">
                  <SegmentedBar
                    percent={blockStats.percent}
                    segments={24}
                    color={accent}
                    height="md"
                  />
                </div>
              </div>

              {/* Módulos del Bloque */}
              <div className="space-y-4">
                {matchingModules.map((mod) => {
                  const modStats = getModuleStats(mod, completedItems);
                  const isExpanded = isSearching ? true : Boolean(expandedModules[mod.id]);
                  const preloadedResources = Array.isArray(mod.resources) ? mod.resources : [];
                  const moduleCustomResources = Array.isArray(customResources[mod.id])
                    ? customResources[mod.id]
                    : [];
                  const allModuleResources = [...preloadedResources, ...moduleCustomResources];
                  const isResourcesOpen = Boolean(openResources[mod.id]);
                  const isAddingHere = addingResourceFor === mod.id;
                  const isNotesOpen = Boolean(openNotes[mod.id]);
                  const noteValue = notes[mod.id] || '';
                  const hasNote = noteValue.trim().length > 0;

                  const baseItems = onlyPending
                    ? mod.items.filter((it) => !completedItems[it.id])
                    : mod.items;
                  const modTitleMatches =
                    isSearching &&
                    (mod.code.toLowerCase().includes(normalizedQuery) ||
                      mod.title.toLowerCase().includes(normalizedQuery));
                  const visibleItems =
                    isSearching && !modTitleMatches
                      ? baseItems.filter((it) => it.text.toLowerCase().includes(normalizedQuery))
                      : baseItems;
                  const bossMatches =
                    !isSearching ||
                    modTitleMatches ||
                    mod.boss.text.toLowerCase().includes(normalizedQuery);
                  const showBoss = bossMatches && (!onlyPending || !modStats.bossDone);

                  if (onlyPending && visibleItems.length === 0 && !showBoss) {
                    return null;
                  }

                  const cardVariant = modStats.bossDone
                    ? 'violet'
                    : modStats.completed > 0
                      ? 'cyan'
                      : 'neutral';

                  return (
                    <HudCard
                      key={mod.id}
                      variant={cardVariant}
                      innerClassName="p-0 overflow-hidden"
                    >
                      {/* Header desplegable del Módulo */}
                      <button
                        type="button"
                        onClick={() => toggleModule(mod.id)}
                        className="flex w-full min-h-[68px] items-center justify-between gap-3 px-4 py-4 sm:px-5 text-left transition-colors hover:bg-white/[0.03]"
                        aria-expanded={isExpanded}
                      >
                        <div className="min-w-0 flex-1 space-y-2">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-mono text-[11px] font-bold tracking-[0.14em] text-[#00F0FF]">
                              {mod.code}
                            </span>

                            {Array.isArray(mod.techs) && mod.techs.length > 0 && (
                              <div className="flex items-center gap-1.5">
                                {mod.techs.map((tech) => (
                                  <TechIconBadge
                                    key={tech.slug}
                                    slug={tech.slug}
                                    label={tech.label}
                                    status={modStats.status}
                                  />
                                ))}
                              </div>
                            )}

                            {modStats.bossDone ? (
                              <span className="hud-chamfer-xs inline-flex items-center gap-1 border border-[#A855F7]/70 bg-gradient-to-r from-[#A855F7]/30 to-[#00F0FF]/20 px-2 py-0.5 font-mono text-[10px] font-bold uppercase tracking-[0.1em] text-white shadow-glow-violet">
                                <Trophy className="h-3 w-3 text-[#00F0FF]" />
                                100% DOMINADO
                              </span>
                            ) : (
                              <span
                                className={`font-mono text-[10px] uppercase tracking-[0.12em] px-1.5 py-0.5 border ${
                                  modStats.status === 'ACTIVE'
                                    ? 'border-[#00F0FF]/35 bg-[#00F0FF]/10 text-[#9BF8FF]'
                                    : 'border-slate-700 bg-white/[0.02] text-slate-400'
                                }`}
                              >
                                STATUS: {modStats.status}
                              </span>
                            )}

                            {hasNote && (
                              <span className="inline-flex items-center gap-1 font-mono text-[10px] text-[#FFB36B]">
                                <FileText className="h-3 w-3" />
                                NOTA
                              </span>
                            )}
                          </div>

                          <h3 className="text-base sm:text-lg font-semibold leading-snug text-white">
                            {mod.title}
                          </h3>

                          <div className="flex items-center gap-3">
                            <div className="w-32 sm:w-44">
                              <SegmentedBar
                                percent={modStats.percent}
                                segments={12}
                                color={modStats.bossDone ? 'violet' : 'cyan'}
                                height="sm"
                              />
                            </div>
                            <span className="font-mono text-[11px] text-slate-400">
                              {modStats.subDone}/{modStats.subTotal} temas
                              {modStats.bossDone ? ' + Boss' : ''}
                            </span>
                          </div>
                          {modStats.bossDone && modStats.subDone < modStats.subTotal && (
                            <div className="font-mono text-[10px] text-[#FFB36B]">
                              * Faltan {modStats.subTotal - modStats.subDone} subtema
                              {modStats.subTotal - modStats.subDone === 1 ? '' : 's'} por tildar
                            </div>
                          )}
                        </div>

                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-sm border border-[#00F0FF]/20 bg-[#070B12]/60 text-[#00F0FF]">
                          {isExpanded ? (
                            <ChevronUp className="h-5 w-5" />
                          ) : (
                            <ChevronDown className="h-5 w-5" />
                          )}
                        </div>
                      </button>

                      {/* Contenido desplegable */}
                      {isExpanded && (
                        <div className="border-t border-white/10 px-3.5 py-4 sm:px-5 space-y-4 bg-[#0A111C]/55">
                          {/* Subtemas */}
                          <div className="space-y-2">
                            {visibleItems.map((item) => {
                              const checked = Boolean(completedItems[item.id]);
                              const isPopping = justCheckedId === item.id;
                              const isHighlighted = highlightedId === item.id;

                              return (
                                <button
                                  key={item.id}
                                  id={`roadmap-item-${item.id}`}
                                  type="button"
                                  onClick={() => handleToggleItem(item.id, false)}
                                  className={`hud-chamfer-sm flex w-full min-h-[50px] items-center gap-3.5 border px-3.5 py-3 text-left transition-all duration-200 active:scale-[0.99] ${
                                    isHighlighted ? 'animate-hud-flash' : ''
                                  } ${
                                    checked
                                      ? 'border-[#00F0FF]/45 bg-[#00F0FF]/[0.08] shadow-[0_0_16px_rgba(0,240,255,0.08)]'
                                      : 'border-white/10 bg-[#0F1726]/70 hover:border-[#00F0FF]/35 hover:bg-[#131D30]/85'
                                  }`}
                                >
                                  <span
                                    className={`hud-chamfer-xs flex h-7 w-7 shrink-0 items-center justify-center border transition-all duration-200 ${
                                      checked
                                        ? 'border-[#00F0FF] bg-[#00F0FF] text-[#070B12] shadow-glow-cyan'
                                        : 'border-slate-500/70 bg-[#070B12]/70 text-transparent'
                                    } ${isPopping ? 'animate-hud-pop' : ''}`}
                                  >
                                    <Check className="h-4 w-4 stroke-[3]" />
                                  </span>

                                  <span
                                    className={`flex-1 text-sm leading-relaxed transition-colors ${
                                      checked ? 'text-slate-300 line-through decoration-[#00F0FF]/55' : 'text-slate-100'
                                    }`}
                                  >
                                    <CodeText text={item.text} />
                                  </span>
                                </button>
                              );
                            })}
                          </div>

                          {/* Criterio de Pase (Misión / Boss Check) */}
                          {showBoss && (
                            <div
                              id={`roadmap-item-${mod.boss.id}`}
                              className={`hud-chamfer-sm relative overflow-hidden border p-4 transition-all duration-300 ${
                                highlightedId === mod.boss.id ? 'animate-hud-flash' : ''
                              } ${
                                modStats.bossDone
                                  ? 'border-[#A855F7]/75 bg-gradient-to-br from-[#A855F7]/20 via-[#0F1726] to-[#00F0FF]/15 shadow-glow-violet'
                                  : 'border-[#FF6B6B]/55 bg-gradient-to-br from-[#FF6B6B]/15 via-[#0F1726] to-[#A855F7]/15 shadow-glow-coral'
                              }`}
                            >
                              <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
                                <div className="flex items-center gap-2 font-mono text-[11px] font-bold uppercase tracking-[0.14em]">
                                  {modStats.bossDone ? (
                                    <>
                                      <Sparkles className="h-4 w-4 text-[#00F0FF]" />
                                      <span className="text-[#E2C6FF]">
                                        BOSS_CHECK // SUPERADO
                                      </span>
                                    </>
                                  ) : (
                                    <>
                                      <Shield className="h-4 w-4 text-[#FF6B6B]" />
                                      <span className="text-[#FF9E9E]">
                                        BOSS_CHECK // CRITERIO DE PASE
                                      </span>
                                    </>
                                  )}
                                </div>
                                {modStats.bossDone && (
                                  <span className="hud-chamfer-xs bg-[#00F0FF]/20 border border-[#00F0FF]/50 px-2 py-0.5 font-mono text-[10px] font-bold text-[#9BF8FF]">
                                    100% DOMINADO
                                  </span>
                                )}
                              </div>

                              <p className="text-sm leading-relaxed text-slate-100 mb-3.5">
                                <CodeText text={mod.boss.text} />
                              </p>

                              <button
                                type="button"
                                onClick={() => handleToggleItem(mod.boss.id, true)}
                                className={`hud-chamfer-sm flex w-full min-h-[48px] items-center justify-center gap-2.5 px-4 py-2.5 font-mono text-xs font-bold uppercase tracking-[0.12em] transition-all active:scale-[0.98] ${
                                  modStats.bossDone
                                    ? 'border border-[#00F0FF]/50 bg-[#00F0FF]/15 text-[#9BF8FF] hover:bg-[#00F0FF]/25'
                                    : 'bg-gradient-to-r from-[#FF6B6B] via-[#C026D3] to-[#A855F7] text-white shadow-glow-violet hover:brightness-110'
                                } ${justCheckedId === mod.boss.id ? 'animate-hud-pop' : ''}`}
                              >
                                {modStats.bossDone ? (
                                  <>
                                    <Check className="h-4 w-4 stroke-[3]" />
                                    <span>Módulo dominado (clic para desmarcar)</span>
                                  </>
                                ) : (
                                  <>
                                    <Trophy className="h-4 w-4" />
                                    <span>Completar criterio de pase</span>
                                  </>
                                )}
                              </button>
                            </div>
                          )}

                          {/* Material de Estudio / Recursos (colapsable) */}
                          <div className="border-t border-white/10 pt-3">
                            <button
                              type="button"
                              onClick={() => toggleResourcesDrawer(mod.id)}
                              className="flex w-full min-h-[44px] items-center justify-between gap-2 px-2 py-1.5 font-mono text-[11px] uppercase tracking-[0.14em] text-slate-300 transition hover:text-[#00F0FF]"
                              aria-expanded={isResourcesOpen}
                            >
                              <span className="flex items-center gap-2 min-w-0">
                                <BookOpen className="h-4 w-4 shrink-0 text-[#00F0FF]" />
                                <span className="truncate">MATERIAL DE ESTUDIO // INTEL</span>
                                <span className="hud-chamfer-xs shrink-0 border border-[#00F0FF]/35 bg-[#00F0FF]/10 px-1.5 py-0.5 text-[10px] font-bold text-[#9BF8FF]">
                                  {allModuleResources.length}
                                </span>
                              </span>
                              <span className="shrink-0 text-[10px] text-slate-500">
                                {isResourcesOpen ? 'OCULTAR' : 'VER'}
                              </span>
                            </button>

                            {isResourcesOpen && (
                              <div className="mt-2.5 space-y-2.5">
                                {allModuleResources.length === 0 ? (
                                  <div className="hud-chamfer-xs border border-white/10 bg-[#070B12]/70 px-3 py-3 font-mono text-xs text-slate-500">
                                    Aún no hay recursos en este módulo.
                                  </div>
                                ) : (
                                  <div className="space-y-2">
                                    {allModuleResources.map((res) => {
                                      const meta =
                                        RESOURCE_TYPE_META[res.type] || RESOURCE_TYPE_META.docs;
                                      const TypeIcon = meta.Icon;

                                      return (
                                        <div
                                          key={res.id}
                                          className="hud-chamfer-xs group flex items-stretch gap-1.5 border border-[#00F0FF]/20 bg-[#070B12]/75 transition-all hover:border-[#00F0FF]/55 hover:bg-[#0D1626]"
                                        >
                                          <a
                                            href={res.url}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            className="flex min-h-[48px] min-w-0 flex-1 items-center gap-3 px-3 py-2.5"
                                          >
                                            <TypeIcon
                                              className={`h-4 w-4 shrink-0 ${meta.iconClass}`}
                                            />
                                            <div className="min-w-0 flex-1">
                                              <div className="text-xs sm:text-sm font-medium leading-snug text-slate-100 group-hover:text-white break-words">
                                                {res.title}
                                              </div>
                                              <div className="mt-1 flex flex-wrap items-center gap-1.5 font-mono text-[10px]">
                                                <span
                                                  className={`rounded-[2px] border px-1.5 py-[1px] font-semibold uppercase tracking-[0.06em] ${meta.badgeClass}`}
                                                >
                                                  [{meta.label} · {res.lang}]
                                                </span>
                                                {res.isCustom && (
                                                  <span className="rounded-[2px] border border-[#FF9F43]/40 bg-[#FF9F43]/10 px-1.5 py-[1px] font-semibold uppercase tracking-[0.06em] text-[#FFC991]">
                                                    PROPIO
                                                  </span>
                                                )}
                                              </div>
                                            </div>
                                            <ExternalLink className="h-3.5 w-3.5 shrink-0 text-slate-500 transition-colors group-hover:text-[#00F0FF]" />
                                          </a>

                                          {res.isCustom && (
                                            <button
                                              type="button"
                                              onClick={() => {
                                                if (typeof onDeleteCustomResource === 'function') {
                                                  onDeleteCustomResource(mod.id, res.id);
                                                }
                                              }}
                                              aria-label={`Eliminar recurso ${res.title}`}
                                              title="Eliminar recurso personalizado"
                                              className="flex w-10 shrink-0 items-center justify-center border-l border-white/10 text-slate-500 transition hover:bg-[#FF6B6B]/15 hover:text-[#FF6B6B]"
                                            >
                                              <Trash2 className="h-3.5 w-3.5" />
                                            </button>
                                          )}
                                        </div>
                                      );
                                    })}
                                  </div>
                                )}

                                {/* Botón / formulario para agregar link propio */}
                                {!isAddingHere ? (
                                  <button
                                    type="button"
                                    onClick={() => openAddResourceForm(mod.id)}
                                    className="hud-chamfer-xs inline-flex min-h-[40px] items-center gap-1.5 border border-dashed border-[#00F0FF]/40 bg-[#00F0FF]/5 px-3 py-1.5 font-mono text-[11px] font-semibold text-[#9BF8FF] transition hover:border-[#00F0FF]/70 hover:bg-[#00F0FF]/15"
                                  >
                                    <Plus className="h-3.5 w-3.5" />
                                    <span>Agregar link</span>
                                  </button>
                                ) : (
                                  <form
                                    onSubmit={(e) => handleSubmitCustomResource(e, mod.id)}
                                    className="hud-chamfer-sm border border-[#A855F7]/40 bg-[#0A111C]/70 backdrop-blur-[8px] p-3.5 space-y-3"
                                  >
                                    <div className="flex items-center justify-between font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-[#C084FC]">
                                      <span>NUEVO RECURSO PERSONALIZADO</span>
                                      <button
                                        type="button"
                                        onClick={cancelAddResourceForm}
                                        className="text-slate-400 hover:text-white"
                                        aria-label="Cancelar"
                                      >
                                        <X className="h-4 w-4" />
                                      </button>
                                    </div>

                                    <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                                      <input
                                        type="text"
                                        value={resourceForm.title}
                                        onChange={(e) =>
                                          setResourceForm((prev) => ({
                                            ...prev,
                                            title: e.target.value,
                                            error: '',
                                          }))
                                        }
                                        placeholder="Título (ej: Video de Pandas)"
                                        className="hud-chamfer-xs min-h-[42px] border border-[#00F0FF]/25 bg-[#070B12] px-3 text-base sm:text-sm text-white placeholder:text-slate-500 focus:border-[#00F0FF]/70 focus:outline-none"
                                      />
                                      <input
                                        type="text"
                                        value={resourceForm.url}
                                        onChange={(e) => handleResourceUrlChange(e.target.value)}
                                        placeholder="URL (https://...)"
                                        className="hud-chamfer-xs min-h-[42px] border border-[#00F0FF]/25 bg-[#070B12] px-3 font-mono text-base sm:text-xs text-white placeholder:text-slate-500 focus:border-[#00F0FF]/70 focus:outline-none"
                                      />
                                    </div>

                                    <div className="flex flex-wrap items-center gap-2">
                                      <select
                                        value={resourceForm.type}
                                        onChange={(e) =>
                                          setResourceForm((prev) => ({
                                            ...prev,
                                            type: e.target.value,
                                          }))
                                        }
                                        aria-label="Tipo de recurso"
                                        className="hud-chamfer-xs min-h-[40px] border border-white/15 bg-[#070B12] px-2.5 font-mono text-base sm:text-[11px] text-slate-100 focus:border-[#00F0FF]/60 focus:outline-none"
                                      >
                                        <option value="docs">DOCS</option>
                                        <option value="interactive">INTERACTIVE</option>
                                        <option value="course">COURSE</option>
                                        <option value="video">VIDEO</option>
                                      </select>

                                      <select
                                        value={resourceForm.lang}
                                        onChange={(e) =>
                                          setResourceForm((prev) => ({
                                            ...prev,
                                            lang: e.target.value,
                                          }))
                                        }
                                        aria-label="Idioma del recurso"
                                        className="hud-chamfer-xs min-h-[40px] border border-white/15 bg-[#070B12] px-2.5 font-mono text-base sm:text-[11px] text-slate-100 focus:border-[#00F0FF]/60 focus:outline-none"
                                      >
                                        <option value="ES">ES</option>
                                        <option value="EN">EN</option>
                                      </select>

                                      <div className="ml-auto flex items-center gap-2">
                                        <button
                                          type="button"
                                          onClick={cancelAddResourceForm}
                                          className="hud-chamfer-xs min-h-[40px] border border-white/15 px-3 font-mono text-[11px] text-slate-300 transition hover:text-white"
                                        >
                                          Cancelar
                                        </button>
                                        <button
                                          type="submit"
                                          className="hud-chamfer-xs min-h-[40px] bg-gradient-to-r from-[#A855F7] to-[#7C3AED] px-3.5 font-mono text-[11px] font-bold uppercase text-white shadow-glow-violet transition hover:brightness-110"
                                        >
                                          Guardar
                                        </button>
                                      </div>
                                    </div>

                                    {resourceForm.error && (
                                      <p className="font-mono text-[11px] text-[#FF8787]">
                                        {resourceForm.error}
                                      </p>
                                    )}
                                  </form>
                                )}
                              </div>
                            )}
                          </div>

                          {/* Notas Personales por Módulo (colapsable) */}
                          <div className="border-t border-white/10 pt-3">
                            <button
                              type="button"
                              onClick={() => toggleNotesDrawer(mod.id)}
                              className="flex w-full min-h-[44px] items-center justify-between gap-2 px-2 py-1.5 font-mono text-[11px] uppercase tracking-[0.14em] text-slate-300 transition hover:text-[#00F0FF]"
                            >
                              <span className="flex items-center gap-2">
                                <FileText className="h-4 w-4 text-[#FFB36B]" />
                                <span>Notas personales ({mod.code})</span>
                                {hasNote && (
                                  <span className="h-2 w-2 rounded-full bg-[#FFB36B] shadow-[0_0_8px_#FF9F43]" />
                                )}
                              </span>
                              <span className="text-[10px] text-slate-500">
                                {isNotesOpen ? 'OCULTAR' : hasNote ? 'EDITAR' : 'AGREGAR'}
                              </span>
                            </button>

                            {isNotesOpen && (
                              <div className="mt-2 space-y-1.5">
                                <textarea
                                  value={noteValue}
                                  onChange={(e) => onUpdateNote(mod.id, e.target.value)}
                                  rows={4}
                                  placeholder="Pega links de cursos, comandos útiles, snippets o apuntes rápidos para este módulo..."
                                  className="hud-chamfer-sm w-full resize-y border border-[#00F0FF]/25 bg-[#070B12]/90 px-3.5 py-3 font-mono text-base sm:text-sm leading-relaxed text-slate-100 placeholder:text-slate-500 focus:border-[#00F0FF]/70 focus:outline-none focus:ring-1 focus:ring-[#00F0FF]/40"
                                />
                                <div className="flex items-center justify-between font-mono text-[10px] text-slate-500">
                                  <span>Guardado automático local + cloud</span>
                                  <span>{noteValue.length} chars</span>
                                </div>
                              </div>
                            )}
                          </div>
                        </div>
                      )}
                    </HudCard>
                  );
                })}
              </div>
            </section>
          );
        })}

        {/* Estado vacío si la búsqueda no encuentra resultados */}
        {isSearching && totalMatchingModules === 0 && (
          <HudCard variant="neutral" innerClassName="p-8 text-center space-y-2">
            <Search className="mx-auto h-7 w-7 text-slate-400" />
            <div className="font-mono text-sm font-semibold text-white">
              Sin coincidencias para &ldquo;{searchQuery.trim()}&rdquo;
            </div>
            <p className="text-xs text-slate-400">
              Prueba con términos como Python, SQL, Pandas, PyTorch o Git.
            </p>
          </HudCard>
        )}

        {/* Estado vacío si "Solo pendientes" oculta todo */}
        {!isSearching &&
          onlyPending &&
          visibleBlocks.every((block) =>
            block.modules.every(
              (mod) =>
                mod.items.every((it) => Boolean(completedItems[it.id])) &&
                Boolean(completedItems[mod.boss.id]),
            ),
          ) && (
            <HudCard variant="cyan" innerClassName="p-8 text-center space-y-2">
              <EyeOff className="mx-auto h-7 w-7 text-[#00F0FF]" />
              <div className="font-mono text-sm font-semibold text-white">
                No hay ítems pendientes en esta vista
              </div>
              <p className="text-xs text-slate-400">
                Desactiva &ldquo;Solo pendientes&rdquo; para revisar lo ya completado.
              </p>
            </HudCard>
          )}
      </div>
    </div>
  );
}
