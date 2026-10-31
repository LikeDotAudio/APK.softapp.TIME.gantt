// Part of the APK.audio project — http://APK.audio — made by Anthony Kuzub
// MIT Licence. Free, for everyone, for ever. Full text in LICENSE at the root.
import { state } from '../../../core/state.js';
import { handleConnect, handleEdgesDelete, handleNodesDelete, handleNodeDragStop } from '../events.js';
import { CustomNode } from '../customNode.js';
import { Sidebar } from '../Hierarchy/index.js';
import { Toolbar } from '../toolbar.js';
import { ContextMenu } from '../contextMenu/index.js';
import { isolateTasks } from '../contextMenu/isolate.js';
import { ShapesPanel } from '../shapesPanel.js';
import { buildTree } from '../builder.js';
import { addSubElement } from '../Adding/addSubElement.js';
import { addSibling } from '../Adding/addSibling.js';
import { addRoot } from '../Adding/addRoot.js';
import { reparentTask } from '../contextMenu/reparent.js';
import { nextSelection } from '../navigation/navigate.js';

const ARROW_DIRS = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right' };

const nodeTypes = { default: CustomNode };

/* Accent from the token (vendor/apk-contracts/apk-tokens.css). */
const GLOW = '0 0 0 3px var(--apk-accent), 0 0 20px 5px rgba(var(--apk-accent-rgb), 0.75)';

// Pulsing glow shown on the node you're about to drop ONTO (the future parent),
// so re-parenting has clear live feedback before you release. Injected once.
const DROP_PULSE_CSS = `
@keyframes mindmapDropPulse {
  0%, 100% { box-shadow: 0 0 0 3px #2ecc71, 0 0 14px 4px rgba(46,204,113,0.55); }
  50%      { box-shadow: 0 0 0 6px #2ecc71, 0 0 30px 12px rgba(46,204,113,0.95); }
}
.mindmap-drop-target { animation: mindmapDropPulse 0.8s ease-in-out infinite; }
`;
if (typeof document !== 'undefined' && !document.getElementById('mindmap-drop-pulse-style')) {
    const styleEl = document.createElement('style');
    styleEl.id = 'mindmap-drop-pulse-style';
    styleEl.textContent = DROP_PULSE_CSS;
    document.head.appendChild(styleEl);
}

// Persisted across Mind Map rebuilds (every edit re-renders the whole view).
// Lets us restore the pan/zoom after a rebuild instead of re-fitting, so e.g.
// pressing Tab to add a node doesn't change the zoom.
let savedViewport = null;

/**
 * Navigator component for the Mind Map (the ReactFlow canvas + MiniMap).
 *  - Toolbar switches layout style, isolates/shows-all, opens the shapes panel.
 *  - Hierarchy menu (left) mirrors the tree; clicking a row focuses that node.
 *  - Nodes (incl. parents) can be freely dragged; positions persist per layout.
 *  - Selecting a node glows it and centers the canvas; in the radial layout it
 *    re-roots the whole "universe" around the selected node.
 *  - Right-clicking a node opens the context menu (isolate / move to parent).
 *  - TAB on a selected Root/Parent/Child adds a new sub-element.
 *
 * @param {Array} flatTasks - Flattened tasks (drives layout, hierarchy, shapes).
 */
export function createFlowComponent(flatTasks) {
    const e = React.createElement;
    const {
        ReactFlow, Controls, Background, MiniMap, ReactFlowProvider,
        useNodesState, useEdgesState
    } = window.ReactFlow;
    const { useRef, useState, useMemo, useEffect } = React;

    function Inner() {
        const rfInstance = useRef(null);
        const [selectedIds, setSelectedIds] = useState([]);
        const primaryId = selectedIds.length ? selectedIds[selectedIds.length - 1] : null;
        const [layout, setLayout] = useState(state.mindMapLayout || 'horizontal');
        const [menu, setMenu] = useState(null);
        const [shapesOpen, setShapesOpen] = useState(false);
        const [shapesVersion, setShapesVersion] = useState(0);
        const [radialCenterId, setRadialCenterId] = useState(null);
        const [isolateId, setIsolateId] = useState(null);
        // The node currently being hovered as a drop target while dragging (pulses).
        const [dragOverId, setDragOverId] = useState(null);

        // The tasks actually shown (full set, or the isolated subset).
        const viewTasks = isolateId ? isolateTasks(flatTasks, isolateId) : flatTasks;

        // Initial graph; ReactFlow then owns node/edge state so drags persist.
        const initial = useMemo(() => buildTree(viewTasks, layout, { isolateFocusId: isolateId }), []); // eslint-disable-line
        const [rfNodes, setRfNodes, onNodesChange] = useNodesState(initial.nodes);
        const [rfEdges, setRfEdges, onEdgesChange] = useEdgesState(initial.edges);

        // Rebuild when layout / radial center / shapes / isolation changes.
        const firstRun = useRef(true);
        const prevLayout = useRef(layout);
        const prevIsolate = useRef(isolateId);
        useEffect(() => {
            if (firstRun.current) { firstRun.current = false; prevLayout.current = layout; prevIsolate.current = isolateId; return; }
            const { nodes, edges } = buildTree(viewTasks, layout, { centerId: radialCenterId, isolateFocusId: isolateId });
            setRfNodes(nodes);
            setRfEdges(edges);
            const layoutChanged = prevLayout.current !== layout;
            const isolateChanged = prevIsolate.current !== isolateId;
            prevLayout.current = layout;
            prevIsolate.current = isolateId;
            // Wait two frames so ReactFlow has applied + measured the new nodes
            // before we move the viewport, otherwise fitView/setCenter use stale
            // bounds and the canvas doesn't actually pan.
            requestAnimationFrame(() => requestAnimationFrame(() => {
                const inst = rfInstance.current;
                if (!inst) return;
                if (layout === 'radial' && radialCenterId && !isolateChanged) {
                    const zoom = inst.getZoom ? Math.max(inst.getZoom(), 0.8) : 1;
                    inst.setCenter(0, 0, { zoom, duration: 500 });
                } else if (layoutChanged || isolateChanged) {
                    inst.fitView({ duration: 400, padding: 0.2 });
                }
            }));
        }, [layout, radialCenterId, shapesVersion, isolateId]);

        // Glow every selected node without disturbing stored positions; the live
        // drop target gets a pulsing class (see DROP_PULSE_CSS) on top of that.
        const displayNodes = rfNodes.map(n => {
            const isDropTarget = n.id === dragOverId;
            const isSelected = selectedIds.includes(n.id);
            if (!isDropTarget && !isSelected) return n;
            return {
                ...n,
                className: isDropTarget ? `${n.className || ''} mindmap-drop-target`.trim() : n.className,
                style: isSelected ? { ...n.style, boxShadow: GLOW, zIndex: 10 } : { ...n.style, zIndex: 10 }
            };
        });

        const onSelectLayout = (key) => {
            state.mindMapLayout = key; // persist across full re-renders
            setLayout(key);
            setMenu(null);
        };

        const onInit = (instance) => {
            rfInstance.current = instance;
            // Restore the previous pan/zoom after a rebuild so edits don't reset it.
            if (savedViewport && instance.setViewport) instance.setViewport(savedViewport);
        };

        const onMoveEnd = (_evt, viewport) => { if (viewport) savedViewport = viewport; };

        // The node `node` is being dropped onto, if any: the first intersecting
        // node that isn't itself, a descendant, or its current parent. Shared by
        // the live drag highlight and the actual drop so they always agree.
        const findDropTarget = (node) => {
            const inst = rfInstance.current;
            if (!inst || !inst.getIntersectingNodes) return null;
            const currentParent = node.id.includes('.') ? node.id.slice(0, node.id.lastIndexOf('.')) : '';
            const hits = inst.getIntersectingNodes(node) || [];
            return hits.find(h =>
                h.id !== node.id &&
                !h.id.startsWith(node.id + '.') && // not a descendant
                h.id !== currentParent             // not already its parent
            ) || null;
        };

        // While dragging, pulse the node we'd re-parent onto if released now.
        const onNodeDrag = (event, node) => {
            const target = findDropTarget(node);
            setDragOverId(target ? target.id : null);
        };

        // Drop a node onto another node to RECONNECT it under that parent;
        // dropping in empty space just saves the free position.
        const onNodeDragStop = (event, node) => {
            const target = findDropTarget(node);
            setDragOverId(null);
            if (target) {
                reparentTask(node.id, target.id);
            } else {
                handleNodeDragStop(event, node);
            }
        };

        // Double-click empty canvas: add a new central theme (root), or a child
        // of the selected node if one is selected.
        const onPaneDoubleClick = () => {
            if (primaryId) addSubElement(primaryId);
            else addRoot();
        };

        // Keep the global selection set (used by other views) in sync.
        const syncGlobal = (ids) => {
            state.selectedTaskFullIds.clear();
            ids.forEach(id => state.selectedTaskFullIds.add(id));
        };

        // Toggle a node in/out of the current multi-selection (Shift/Ctrl click).
        const toggleSelect = (id) => {
            setSelectedIds(prev => {
                const next = prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id];
                syncGlobal(next);
                return next;
            });
        };

        // Select an entire branch: the node plus all its descendants (long press).
        const selectBranch = (id) => {
            const branch = viewTasks
                .filter(t => t.fullId === id || t.fullId.startsWith(id + '.'))
                .map(t => t.fullId);
            const ids = branch.length ? branch : [id];
            setSelectedIds(ids);
            syncGlobal(ids);
        };

        // Select a single node: glow + sync selection, then center. In radial,
        // selecting re-roots the universe — unless reRootRadial is false (arrow
        // navigation), which just selects + pans to the node's current position.
        const focusNode = (fullId, reRootRadial = true) => {
            setSelectedIds([fullId]);
            syncGlobal([fullId]);

            if (layout === 'radial' && reRootRadial) {
                setRadialCenterId(fullId); // effect rebuilds + centers on origin
                return;
            }
            const node = rfNodes.find(n => n.id === fullId);
            const instance = rfInstance.current;
            if (node && instance) {
                const width = (node.style && node.style.width) || 250;
                const zoom = instance.getZoom ? Math.max(instance.getZoom(), 0.9) : 1;
                instance.setCenter(node.position.x + width / 2, node.position.y + 30, { zoom, duration: 500 });
            }
        };

        // Isolate around a node; in radial, also re-root the radial on it so the
        // isolated view is centered as a radial.
        const doIsolate = (id) => {
            if (!id) return;
            setIsolateId(id);
            if (layout === 'radial') setRadialCenterId(id);
        };

        // Long-press on a node (dispatched from the node) selects its whole branch.
        useEffect(() => {
            const onBranch = (e) => { if (e.detail && e.detail.id) selectBranch(e.detail.id); };
            window.addEventListener('mindmap:selectBranch', onBranch);
            return () => window.removeEventListener('mindmap:selectBranch', onBranch);
        }, [viewTasks]);

        const onNodeClick = (event, node) => {
            if (event.shiftKey || event.ctrlKey || event.metaKey) {
                toggleSelect(node.id);
            } else {
                focusNode(node.id);
            }
        };

        // Global keyboard shortcuts for the Mind Map. Bound on window (capture) so
        // they work regardless of which element has focus — otherwise TAB just
        // moves focus between page buttons. Skipped while editing a text field.
        useEffect(() => {
            const onKey = (e) => {
                if (state.currentView !== 'mindmap') return;
                const ae = document.activeElement;
                if (ae && (ae.tagName === 'INPUT' || ae.tagName === 'TEXTAREA')) return;

                if (e.key === 'Escape') { setMenu(null); return; }
                if (e.key === 'Tab') {
                    if (!primaryId) return;
                    e.preventDefault(); e.stopImmediatePropagation();
                    addSubElement(primaryId);
                } else if (e.key === 'Enter') {
                    if (!primaryId) return;
                    e.preventDefault(); e.stopImmediatePropagation();
                    addSibling(primaryId);
                } else if (e.key === 'F2') {
                    if (!primaryId) return;
                    e.preventDefault(); e.stopImmediatePropagation();
                    window.dispatchEvent(new CustomEvent('mindmap:edit', { detail: { id: primaryId } }));
                } else if (ARROW_DIRS[e.key]) {
                    e.preventDefault(); e.stopImmediatePropagation();
                    const next = nextSelection(viewTasks, primaryId, ARROW_DIRS[e.key]);
                    if (next) focusNode(next, false);
                }
            };
            window.addEventListener('keydown', onKey, true);
            return () => window.removeEventListener('keydown', onKey, true);
        }, [primaryId, viewTasks, layout, isolateId]);

        const onNodeContextMenu = (event, node) => {
            event.preventDefault();
            setSelectedIds([node.id]);
            syncGlobal([node.id]);
            setMenu({ fullId: node.id, x: event.clientX, y: event.clientY });
        };

        const closeMenu = () => setMenu(null);

        return e('div', {
            style: { display: 'flex', flexDirection: 'column', width: '100%', height: '100%' },
            onClick: closeMenu
        },
            e(Toolbar, {
                active: layout,
                onSelect: onSelectLayout,
                onToggleShapes: () => setShapesOpen(o => !o),
                shapesOpen,
                onIsolate: () => doIsolate(primaryId),
                onShowAll: () => setIsolateId(null),
                isolated: !!isolateId,
                canIsolate: !!primaryId
            }),
            e('div', { style: { display: 'flex', flexGrow: 1, minHeight: 0 } },
                e(Sidebar, { flatTasks: viewTasks, selectedId: primaryId, onFocus: focusNode }),
                e('div', {
                    style: { position: 'relative', flexGrow: 1, height: '100%', background: '#1a1c1e' },
                    tabIndex: 0,
                    onDoubleClick: onPaneDoubleClick
                },
                    e(ReactFlow, {
                        nodes: displayNodes,
                        edges: rfEdges,
                        onNodesChange,
                        onEdgesChange,
                        nodeTypes,
                        fitView: !savedViewport, // only auto-fit on the first ever render
                        nodesConnectable: true,
                        nodesDraggable: true,
                        elementsSelectable: true,
                        zoomOnDoubleClick: false,
                        onInit,
                        onMoveEnd,
                        onNodeClick,
                        onNodeContextMenu,
                        onNodeDrag,
                        onNodeDragStop,
                        onPaneClick: closeMenu,
                        onConnect: handleConnect,
                        onEdgesDelete: handleEdgesDelete,
                        onNodesDelete: handleNodesDelete
                    },
                    e(Controls, { style: { background: '#3e444a', fill: '#fff', border: 'none' } }),
                    e(Background, { color: '#333', gap: 16 }),
                    e(MiniMap, {
                        nodeColor: (n) => n.style.background,
                        maskColor: 'rgba(0,0,0,0.4)',
                        style: { background: '#242629' },
                        pannable: true,
                        zoomable: true
                    })
                    ),
                    shapesOpen ? e(ShapesPanel, { onChange: () => setShapesVersion(v => v + 1) }) : null
                )
            ),
            e(ContextMenu, {
                menu,
                flatTasks,
                isolated: !!isolateId,
                onIsolate: (id) => doIsolate(id),
                onShowAll: () => setIsolateId(null),
                onAddChild: (id) => addSubElement(id),
                onAddSibling: (id) => addSibling(id),
                onClose: closeMenu
            })
        );
    }

    return () => e(ReactFlowProvider, null, e(Inner));
}
