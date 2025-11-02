import React, { useState, useEffect, useRef } from 'react';
import { Play, Pause, SkipForward, SkipBack, RotateCcw, Plus } from 'lucide-react';

const MSTVisualizer = () => {
  const [edges, setEdges] = useState([]);
  const [inputEdge, setInputEdge] = useState({ from: '', to: '', weight: '' });
  const [algorithm, setAlgorithm] = useState('prim');
  const [startNode, setStartNode] = useState('A');
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentStep, setCurrentStep] = useState(0);
  const [steps, setSteps] = useState([]);
  const [speed, setSpeed] = useState(1000);
  const canvasRef = useRef(null);
  const intervalRef = useRef(null);
  const fromInputRef = useRef(null);
  const toInputRef = useRef(null);
  const weightInputRef = useRef(null);

  const sampleGraph = [
    { from: 'A', to: 'B', weight: 4 },
    { from: 'A', to: 'C', weight: 2 },
    { from: 'B', to: 'C', weight: 1 },
    { from: 'B', to: 'D', weight: 5 },
    { from: 'C', to: 'D', weight: 8 },
    { from: 'C', to: 'E', weight: 10 },
    { from: 'D', to: 'E', weight: 2 }
  ];

  const loadSample = () => {
    setEdges(sampleGraph);
    setStartNode('A');
  };

  const addEdge = () => {
    if (inputEdge.from && inputEdge.to && inputEdge.weight) {
      const newEdge = {
        from: inputEdge.from.toUpperCase(),
        to: inputEdge.to.toUpperCase(),
        weight: parseFloat(inputEdge.weight)
      };
      setEdges([...edges, newEdge]);
      setInputEdge({ from: '', to: '', weight: '' });
      fromInputRef.current?.focus();
    }
  };

  const handleKeyPress = (e, field) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      if (field === 'from' && inputEdge.from) {
        toInputRef.current?.focus();
      } else if (field === 'to' && inputEdge.to) {
        weightInputRef.current?.focus();
      } else if (field === 'weight' && inputEdge.weight) {
        addEdge();
      }
    }
  };

  const clearGraph = () => {
    setEdges([]);
    setSteps([]);
    setCurrentStep(0);
    setIsPlaying(false);
  };

  const getAllNodes = () => {
    const nodes = new Set();
    edges.forEach(e => {
      nodes.add(e.from);
      nodes.add(e.to);
    });
    return Array.from(nodes).sort();
  };

  const runPrim = () => {
    if (edges.length === 0) return;
    
    const newSteps = [];
    const nodes = getAllNodes();
    const visited = new Set([startNode]);
    const mstEdges = [];
    let totalWeight = 0;
    
    // Priority Queue implementation (min-heap)
    const priorityQueue = [];

    newSteps.push({
      description: `Starting with node ${startNode}`,
      visited: new Set([startNode]),
      mstEdges: [],
      considering: null,
      comparing: [],
      totalWeight: 0,
      groups: null,
      priorityQueue: []
    });

    // Add all edges from start node to priority queue
    edges.forEach(edge => {
      if (edge.from === startNode || edge.to === startNode) {
        priorityQueue.push(edge);
      }
    });
    priorityQueue.sort((a, b) => a.weight - b.weight);

    newSteps.push({
      description: `Added edges from ${startNode} to priority queue: [${priorityQueue.map(e => `${e.from}-${e.to}(${e.weight})`).join(', ')}]`,
      visited: new Set(visited),
      mstEdges: [],
      considering: null,
      comparing: [],
      totalWeight: 0,
      groups: null,
      priorityQueue: [...priorityQueue]
    });

    while (visited.size < nodes.length && priorityQueue.length > 0) {
      // Find minimum edge in priority queue that connects visited to unvisited
      let minEdge = null;
      let minIndex = -1;

      for (let i = 0; i < priorityQueue.length; i++) {
        const edge = priorityQueue[i];
        const hasFrom = visited.has(edge.from);
        const hasTo = visited.has(edge.to);
        
        if (hasFrom !== hasTo) {
          minEdge = edge;
          minIndex = i;
          break;
        }
      }

      if (!minEdge) break;

      newSteps.push({
        description: `Priority Queue: [${priorityQueue.slice(0, 5).map(e => `${e.from}-${e.to}(${e.weight})`).join(', ')}${priorityQueue.length > 5 ? '...' : ''}] - Extracting minimum: ${minEdge.from}-${minEdge.to}(${minEdge.weight})`,
        visited: new Set(visited),
        mstEdges: [...mstEdges],
        considering: minEdge,
        comparing: [],
        totalWeight,
        groups: null,
        priorityQueue: [...priorityQueue]
      });

      // Remove edge from priority queue
      priorityQueue.splice(minIndex, 1);

      const newNode = visited.has(minEdge.from) ? minEdge.to : minEdge.from;
      visited.add(newNode);
      mstEdges.push(minEdge);
      totalWeight += minEdge.weight;

      newSteps.push({
        description: `Added edge ${minEdge.from}-${minEdge.to} to MST. Node ${newNode} is now visited.`,
        visited: new Set(visited),
        mstEdges: [...mstEdges],
        considering: null,
        comparing: [],
        totalWeight,
        groups: null,
        priorityQueue: [...priorityQueue]
      });

      // Add new edges from the newly visited node
      const newEdges = [];
      edges.forEach(edge => {
        if ((edge.from === newNode && !visited.has(edge.to)) || 
            (edge.to === newNode && !visited.has(edge.from))) {
          newEdges.push(edge);
          priorityQueue.push(edge);
        }
      });

      if (newEdges.length > 0) {
        priorityQueue.sort((a, b) => a.weight - b.weight);
        
        newSteps.push({
          description: `Added edges from ${newNode} to priority queue: [${newEdges.map(e => `${e.from}-${e.to}(${e.weight})`).join(', ')}]`,
          visited: new Set(visited),
          mstEdges: [...mstEdges],
          considering: null,
          comparing: newEdges,
          totalWeight,
          groups: null,
          priorityQueue: [...priorityQueue]
        });
      }
    }

    newSteps.push({
      description: `MST Complete! Total weight: ${totalWeight}`,
      visited: new Set(visited),
      mstEdges: [...mstEdges],
      considering: null,
      comparing: [],
      totalWeight,
      groups: null,
      priorityQueue: []
    });

    setSteps(newSteps);
    setCurrentStep(0);
  };

  const runKruskal = () => {
    if (edges.length === 0) return;
    
    const newSteps = [];
    const nodes = getAllNodes();
    const sortedEdges = [...edges].sort((a, b) => a.weight - b.weight);
    const parent = {};
    const rank = {};
    
    nodes.forEach(node => {
      parent[node] = node;
      rank[node] = 0;
    });

    const find = (node) => {
      if (parent[node] !== node) {
        parent[node] = find(parent[node]);
      }
      return parent[node];
    };

    const union = (n1, n2) => {
      const root1 = find(n1);
      const root2 = find(n2);
      
      if (rank[root1] < rank[root2]) {
        parent[root1] = root2;
      } else if (rank[root1] > rank[root2]) {
        parent[root2] = root1;
      } else {
        parent[root2] = root1;
        rank[root1]++;
      }
    };

    const getGroups = () => {
      const groups = {};
      nodes.forEach(node => {
        const root = find(node);
        if (!groups[root]) groups[root] = [];
        groups[root].push(node);
      });
      return groups;
    };

    const mstEdges = [];
    let totalWeight = 0;

    newSteps.push({
      description: 'Starting Kruskal\'s: All nodes in separate sets',
      visited: new Set(nodes),
      mstEdges: [],
      considering: null,
      comparing: [],
      totalWeight: 0,
      groups: getGroups()
    });

    sortedEdges.forEach(edge => {
      const root1 = find(edge.from);
      const root2 = find(edge.to);

      newSteps.push({
        description: `Considering edge ${edge.from}-${edge.to} (weight: ${edge.weight})`,
        visited: new Set(nodes),
        mstEdges: [...mstEdges],
        considering: edge,
        comparing: [],
        totalWeight,
        groups: getGroups(),
        rejected: false
      });

      if (root1 !== root2) {
        union(edge.from, edge.to);
        mstEdges.push(edge);
        totalWeight += edge.weight;

        newSteps.push({
          description: `Added edge ${edge.from}-${edge.to} to MST, merged sets`,
          visited: new Set(nodes),
          mstEdges: [...mstEdges],
          considering: null,
          comparing: [],
          totalWeight,
          groups: getGroups(),
          rejected: false
        });
      } else {
        newSteps.push({
          description: `Rejected edge ${edge.from}-${edge.to} (would create cycle)`,
          visited: new Set(nodes),
          mstEdges: [...mstEdges],
          considering: edge,
          comparing: [],
          totalWeight,
          groups: getGroups(),
          rejected: true
        });
      }
    });

    newSteps.push({
      description: `MST Complete! Total weight: ${totalWeight}`,
      visited: new Set(nodes),
      mstEdges: [...mstEdges],
      considering: null,
      comparing: [],
      totalWeight,
      groups: getGroups()
    });

    setSteps(newSteps);
    setCurrentStep(0);
  };

  useEffect(() => {
    drawGraph();
  }, [edges, currentStep, steps]);

  useEffect(() => {
    if (isPlaying && currentStep < steps.length - 1) {
      intervalRef.current = setTimeout(() => {
        setCurrentStep(prev => prev + 1);
      }, speed);
    } else if (currentStep >= steps.length - 1) {
      setIsPlaying(false);
    }
    
    return () => {
      if (intervalRef.current) clearTimeout(intervalRef.current);
    };
  }, [isPlaying, currentStep, steps.length, speed]);

  const drawGraph = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    
    const ctx = canvas.getContext('2d');
    const width = canvas.width;
    const height = canvas.height;
    
    ctx.clearRect(0, 0, width, height);
    
    const nodes = getAllNodes();
    if (nodes.length === 0) return;
    
    const positions = {};
    const centerX = width / 2;
    const centerY = height / 2;
    const radius = Math.min(width, height) * 0.35;
    
    nodes.forEach((node, i) => {
      const angle = (i * 2 * Math.PI) / nodes.length - Math.PI / 2;
      positions[node] = {
        x: centerX + radius * Math.cos(angle),
        y: centerY + radius * Math.sin(angle)
      };
    });

    const step = steps[currentStep];
    
    edges.forEach(edge => {
      const from = positions[edge.from];
      const to = positions[edge.to];
      
      let color = '#475569';
      let width = 2;
      
      if (step) {
        const isMST = step.mstEdges.some(e => 
          (e.from === edge.from && e.to === edge.to) || 
          (e.from === edge.to && e.to === edge.from)
        );
        const isConsidering = step.considering && 
          ((step.considering.from === edge.from && step.considering.to === edge.to) ||
           (step.considering.from === edge.to && step.considering.to === edge.from));
        const isComparing = step.comparing && step.comparing.some(e =>
          (e.from === edge.from && e.to === edge.to) ||
          (e.from === edge.to && e.to === edge.from)
        );
        
        if (isMST) {
          color = '#06b6d4';
          width = 4;
        } else if (isConsidering) {
          color = step.rejected ? '#f43f5e' : '#fbbf24';
          width = 4;
        } else if (isComparing) {
          color = '#c084fc';
          width = 3;
        }
      }
      
      ctx.strokeStyle = color;
      ctx.lineWidth = width;
      ctx.beginPath();
      ctx.moveTo(from.x, from.y);
      ctx.lineTo(to.x, to.y);
      ctx.stroke();
      
      const midX = (from.x + to.x) / 2;
      const midY = (from.y + to.y) / 2;
      
      ctx.font = 'bold 14px sans-serif';
      const textWidth = ctx.measureText(edge.weight).width;
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(midX - textWidth/2 - 4, midY - 14, textWidth + 8, 20);
      
      ctx.fillStyle = '#e2e8f0';
      ctx.textAlign = 'center';
      ctx.fillText(edge.weight, midX, midY);
    });

    nodes.forEach(node => {
      const pos = positions[node];
      
      let fillColor = '#1e293b';
      let strokeColor = '#475569';
      if (step && step.visited && step.visited.has(node)) {
        fillColor = '#0891b2';
        strokeColor = '#06b6d4';
      }
      
      ctx.fillStyle = fillColor;
      ctx.beginPath();
      ctx.arc(pos.x, pos.y, 25, 0, 2 * Math.PI);
      ctx.fill();
      ctx.strokeStyle = strokeColor;
      ctx.lineWidth = 3;
      ctx.stroke();
      
      ctx.fillStyle = '#f1f5f9';
      ctx.font = 'bold 18px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(node, pos.x, pos.y);
    });

    if (step && step.groups && algorithm === 'kruskal') {
      const groupColors = ['#fbbf24', '#c084fc', '#fb7185', '#34d399', '#a78bfa'];
      const groupArray = Object.values(step.groups);
      
      groupArray.forEach((group, idx) => {
        if (group.length > 1) {
          const color = groupColors[idx % groupColors.length];
          group.forEach(node => {
            const pos = positions[node];
            ctx.strokeStyle = color;
            ctx.lineWidth = 3;
            ctx.setLineDash([5, 5]);
            ctx.beginPath();
            ctx.arc(pos.x, pos.y, 32, 0, 2 * Math.PI);
            ctx.stroke();
            ctx.setLineDash([]);
          });
        }
      });
    }
  };

  const handlePlayPause = () => {
    if (steps.length === 0) {
      if (algorithm === 'prim') runPrim();
      else runKruskal();
    }
    setIsPlaying(!isPlaying);
  };

  const handleNext = () => {
    if (steps.length === 0) {
      if (algorithm === 'prim') runPrim();
      else runKruskal();
    } else if (currentStep < steps.length - 1) {
      setCurrentStep(currentStep + 1);
    }
  };

  const handlePrev = () => {
    if (currentStep > 0) {
      setCurrentStep(currentStep - 1);
    }
  };

  const handleRestart = () => {
    setCurrentStep(0);
    setIsPlaying(false);
  };

  const nodes = getAllNodes();
  const currentStepData = steps[currentStep];

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-950 via-slate-900 to-gray-900 p-6">
      <div className="max-w-7xl mx-auto">
        <h1 className="text-4xl font-bold text-cyan-400 mb-2 text-center">Minimum Spanning Tree Visualizer</h1>
        <p className="text-slate-400 text-center mb-6">Learn Prim's and Kruskal's Algorithms Step-by-Step</p>
        
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-4">
            <div className="bg-slate-900/80 backdrop-blur rounded-lg p-4 shadow-2xl border border-slate-700/50">
              <div className="flex items-center justify-between mb-4">
                <div className="text-slate-200">
                  <span className="font-semibold">Step {currentStep + 1} of {steps.length || 1}</span>
                  {currentStepData && (
                    <span className="ml-4 text-cyan-400 font-semibold">
                      MST Weight: {currentStepData.totalWeight}
                    </span>
                  )}
                </div>
              </div>
              
              <div className="flex items-center gap-2 mb-4">
                <button
                  onClick={handlePlayPause}
                  className="bg-cyan-600 hover:bg-cyan-700 text-white px-4 py-2 rounded-lg flex items-center gap-2 transition-all shadow-lg hover:shadow-cyan-500/50"
                >
                  {isPlaying ? <Pause size={20} /> : <Play size={20} />}
                  {isPlaying ? 'Pause' : 'Play'}
                </button>
                
                <button
                  onClick={handlePrev}
                  disabled={currentStep === 0}
                  className="bg-slate-700 hover:bg-slate-600 disabled:bg-slate-800 disabled:text-slate-600 text-white px-4 py-2 rounded-lg flex items-center gap-2 transition-colors"
                >
                  <SkipBack size={20} />
                </button>
                
                <button
                  onClick={handleNext}
                  disabled={steps.length > 0 && currentStep === steps.length - 1}
                  className="bg-slate-700 hover:bg-slate-600 disabled:bg-slate-800 disabled:text-slate-600 text-white px-4 py-2 rounded-lg flex items-center gap-2 transition-colors"
                >
                  <SkipForward size={20} />
                </button>
                
                <button
                  onClick={handleRestart}
                  className="bg-slate-700 hover:bg-slate-600 text-white px-4 py-2 rounded-lg flex items-center gap-2 transition-colors"
                >
                  <RotateCcw size={20} />
                </button>
                
                <div className="flex-1 flex items-center gap-3 ml-4">
                  <span className="text-slate-300 text-sm whitespace-nowrap">Speed:</span>
                  <input
                    type="range"
                    min="200"
                    max="2000"
                    step="200"
                    value={2200 - speed}
                    onChange={(e) => setSpeed(2200 - parseInt(e.target.value))}
                    className="flex-1 h-2 bg-slate-700 rounded-lg appearance-none cursor-pointer accent-cyan-500"
                  />
                  <span className="text-cyan-400 text-xs w-8 font-semibold">{((2200 - speed) / 200).toFixed(0)}x</span>
                </div>
              </div>
              
              <div className="flex gap-4 text-sm mb-4 flex-wrap">
                <div className="flex items-center gap-2">
                  <div className="w-4 h-4 bg-slate-700 rounded border border-slate-600"></div>
                  <span className="text-slate-400">Unvisited</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="w-4 h-4 bg-cyan-600 rounded border-2 border-cyan-400"></div>
                  <span className="text-slate-400">Visited</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="w-8 h-1 bg-slate-600"></div>
                  <span className="text-slate-400">Edge</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="w-8 h-1 bg-cyan-500"></div>
                  <span className="text-slate-400">In MST</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="w-8 h-1 bg-purple-400"></div>
                  <span className="text-slate-400">Comparing</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="w-8 h-1 bg-yellow-400"></div>
                  <span className="text-slate-400">Selected</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="w-8 h-1 bg-rose-500"></div>
                  <span className="text-slate-400">Rejected</span>
                </div>
              </div>
            </div>
            
            <div className="grid grid-cols-3 gap-4">
              <div className="col-span-2 bg-slate-900/80 backdrop-blur rounded-lg p-4 shadow-2xl border border-slate-700/50">
                <canvas 
                  ref={canvasRef} 
                  width={600} 
                  height={500}
                  className="w-full bg-slate-950 rounded border border-slate-800"
                />
              </div>
              
              <div className="bg-slate-900/80 backdrop-blur rounded-lg p-4 shadow-2xl border border-slate-700/50">
                <h3 className="text-cyan-400 font-semibold mb-3 text-lg">Current Step</h3>
                {steps.length > 0 && currentStepData ? (
                  <div className="space-y-4">
                    <div className="bg-cyan-950/50 border-2 border-cyan-600 p-4 rounded-lg">
                      <div className="flex items-start gap-2 mb-3">
                        <span className="font-bold text-cyan-400 text-lg">
                          #{currentStep + 1}
                        </span>
                        <div className="flex-1">
                          <p className="text-slate-200 font-medium leading-relaxed text-sm">
                            {currentStepData.description}
                          </p>
                        </div>
                      </div>
                      {currentStepData.totalWeight > 0 && (
                        <div className="pt-3 border-t border-cyan-800">
                          <span className="text-cyan-300 font-semibold">
                            Current: {currentStepData.totalWeight}
                          </span>
                        </div>
                      )}
                    </div>
                    
                    <div className="bg-slate-800/80 p-3 rounded-lg border border-slate-700">
                      <h4 className="text-slate-300 font-semibold text-sm mb-2">Info:</h4>
                      <ul className="text-slate-400 text-xs space-y-1 list-disc list-inside">
                        {currentStepData.comparing && currentStepData.comparing.length > 0 && (
                          <li>Comparing {currentStepData.comparing.length} edges</li>
                        )}
                        {currentStepData.considering && !currentStepData.rejected && (
                          <li>Minimum edge selected</li>
                        )}
                        {currentStepData.rejected && (
                          <li>Rejected (creates cycle)</li>
                        )}
                        {currentStepData.mstEdges && (
                          <li>{currentStepData.mstEdges.length} edges in MST</li>
                        )}
                        {currentStepData.visited && (
                          <li>{currentStepData.visited.size} nodes visited</li>
                        )}
                      </ul>
                    </div>

                    {currentStepData.groups && (
                      <div className="bg-slate-800/80 p-3 rounded-lg border border-slate-700">
                        <h4 className="text-slate-300 font-semibold text-sm mb-2">Sets:</h4>
                        <div className="space-y-1">
                          {Object.values(currentStepData.groups).map((group, idx) => (
                            <div key={idx} className="text-slate-400 text-xs">
                              {idx + 1}: {group.join(', ')}
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {currentStepData.priorityQueue && currentStepData.priorityQueue.length > 0 && (
                      <div className="bg-slate-800/80 p-3 rounded-lg border border-slate-700">
                        <h4 className="text-yellow-400 font-semibold text-sm mb-2">Priority Queue:</h4>
                        <div className="space-y-1 max-h-32 overflow-y-auto">
                          {currentStepData.priorityQueue.slice(0, 8).map((edge, idx) => (
                            <div key={idx} className="text-slate-300 text-xs bg-slate-900/50 px-2 py-1 rounded">
                              {edge.from}-{edge.to}: {edge.weight}
                            </div>
                          ))}
                          {currentStepData.priorityQueue.length > 8 && (
                            <div className="text-slate-500 text-xs italic">
                              +{currentStepData.priorityQueue.length - 8} more...
                            </div>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="text-slate-500 text-sm italic p-4 bg-slate-800/50 rounded-lg border border-slate-700">
                    <p className="mb-2">Press Play to start</p>
                    <p className="text-xs">Step details will appear here</p>
                  </div>
                )}
              </div>
            </div>
          </div>
          
          <div className="space-y-4">
            <div className="bg-slate-900/80 backdrop-blur rounded-lg p-4 shadow-2xl border border-slate-700/50">
              <h3 className="text-cyan-400 font-semibold mb-3">Algorithm</h3>
              <select
                value={algorithm}
                onChange={(e) => {
                  setAlgorithm(e.target.value);
                  setSteps([]);
                  setCurrentStep(0);
                  setIsPlaying(false);
                }}
                className="w-full bg-slate-800 text-slate-200 px-3 py-2 rounded border border-slate-600 mb-3 focus:outline-none focus:border-cyan-500 focus:ring-1 focus:ring-cyan-500"
              >
                <option value="prim">Prim's Algorithm</option>
                <option value="kruskal">Kruskal's Algorithm</option>
              </select>
              
              {algorithm === 'prim' && (
                <div>
                  <label className="text-slate-400 text-sm mb-1 block">Start Node</label>
                  <select
                    value={startNode}
                    onChange={(e) => setStartNode(e.target.value)}
                    className="w-full bg-slate-800 text-slate-200 px-3 py-2 rounded border border-slate-600 focus:outline-none focus:border-cyan-500 focus:ring-1 focus:ring-cyan-500"
                  >
                    {nodes.map(node => (
                      <option key={node} value={node}>{node}</option>
                    ))}
                  </select>
                </div>
              )}
            </div>
            
            <div className="bg-slate-900/80 backdrop-blur rounded-lg p-4 shadow-2xl border border-slate-700/50">
              <h3 className="text-cyan-400 font-semibold mb-3">Add Edge</h3>
              <div className="space-y-2">
                <input
                  ref={fromInputRef}
                  type="text"
                  placeholder="From (A)"
                  value={inputEdge.from}
                  onChange={(e) => setInputEdge({...inputEdge, from: e.target.value})}
                  onKeyPress={(e) => handleKeyPress(e, 'from')}
                  className="w-full bg-slate-800 text-slate-200 px-3 py-2 rounded border border-slate-600 focus:outline-none focus:border-cyan-500 focus:ring-1 focus:ring-cyan-500 placeholder-slate-500"
                />
                <input
                  ref={toInputRef}
                  type="text"
                  placeholder="To (B)"
                  value={inputEdge.to}
                  onChange={(e) => setInputEdge({...inputEdge, to: e.target.value})}
                  onKeyPress={(e) => handleKeyPress(e, 'to')}
                  className="w-full bg-slate-800 text-slate-200 px-3 py-2 rounded border border-slate-600 focus:outline-none focus:border-cyan-500 focus:ring-1 focus:ring-cyan-500 placeholder-slate-500"
                />
                <input
                  ref={weightInputRef}
                  type="number"
                  placeholder="Weight"
                  value={inputEdge.weight}
                  onChange={(e) => setInputEdge({...inputEdge, weight: e.target.value})}
                  onKeyPress={(e) => handleKeyPress(e, 'weight')}
                  className="w-full bg-slate-800 text-slate-200 px-3 py-2 rounded border border-slate-600 focus:outline-none focus:border-cyan-500 focus:ring-1 focus:ring-cyan-500 placeholder-slate-500"
                />
                <button
                  onClick={addEdge}
                  className="w-full bg-cyan-600 hover:bg-cyan-700 text-white px-4 py-2 rounded flex items-center justify-center gap-2 transition-all shadow-lg hover:shadow-cyan-500/50"
                >
                  <Plus size={20} />
                  Add Edge
                </button>
              </div>
            </div>
            
            <div className="bg-slate-900/80 backdrop-blur rounded-lg p-4 shadow-2xl border border-slate-700/50">
              <h3 className="text-cyan-400 font-semibold mb-3">Quick Actions</h3>
              <div className="space-y-2">
                <button
                  onClick={loadSample}
                  className="w-full bg-purple-600 hover:bg-purple-700 text-white px-4 py-2 rounded transition-all shadow-lg hover:shadow-purple-500/50"
                >
                  Load Sample Graph
                </button>
                <button
                  onClick={clearGraph}
                  className="w-full bg-rose-600 hover:bg-rose-700 text-white px-4 py-2 rounded transition-all shadow-lg hover:shadow-rose-500/50"
                >
                  Clear Graph
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default MSTVisualizer