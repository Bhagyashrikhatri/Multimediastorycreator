import React, { useState, useRef, useCallback } from 'react';
import { Play, Plus, Trash2, Move, Type, Image, Music, Video, Sparkles, Download } from 'lucide-react';

const NODE_TYPES = {
  INPUT: { icon: Download, color: 'bg-gray-500', label: 'Input' },
  PROMPT: { icon: Sparkles, color: 'bg-purple-500', label: 'Story Prompt' },
  TEXT: { icon: Type, color: 'bg-blue-500', label: 'Generate Text' },
  IMAGE: { icon: Image, color: 'bg-green-500', label: 'Generate Image' },
  AUDIO: { icon: Music, color: 'bg-yellow-500', label: 'Generate Audio' },
  VIDEO: { icon: Video, color: 'bg-red-500', label: 'Generate Video' },
  OUTPUT: { icon: Move, color: 'bg-indigo-500', label: 'Output' }
};

export default function StoryWorkflowCanvas() {
  const [nodes, setNodes] = useState([
    { id: 1, type: 'INPUT', x: 50, y: 100, prompt: '', output: null },
    { id: 2, type: 'PROMPT', x: 320, y: 100, prompt: 'A mystical forest adventure', output: null },
    { id: 3, type: 'OUTPUT', x: 590, y: 100, prompt: '', output: null }
  ]);
  const [connections, setConnections] = useState([
    { from: 1, to: 2 },
    { from: 2, to: 3 }
  ]);
  const [selectedNode, setSelectedNode] = useState(null);
  const [showSettings, setShowSettings] = useState(false);
  const [dragging, setDragging] = useState(null);
  const [connecting, setConnecting] = useState(null);
  const [mousePos, setMousePos] = useState({ x: 0, y: 0 });
  const [isRunning, setIsRunning] = useState(false);
  const canvasRef = useRef(null);

  const addNode = (type) => {
    const newNode = {
      id: Date.now(),
      type,
      x: 100 + nodes.length * 30,
      y: 100 + nodes.length * 30,
      prompt: '',
      output: null
    };
    setNodes([...nodes, newNode]);
  };

  const deleteNode = (id) => {
    setNodes(nodes.filter(n => n.id !== id));
    setConnections(connections.filter(c => c.from !== id && c.to !== id));
    if (selectedNode?.id === id) setSelectedNode(null);
  };

  const updateNodePrompt = (id, prompt) => {
    setNodes(nodes.map(n => n.id === id ? { ...n, prompt } : n));
  };

  const openNodeSettings = (node, e) => {
    e.stopPropagation();
    setSelectedNode(node);
    setShowSettings(true);
  };

  const handleMouseDown = (e, nodeId) => {
    if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;
    e.stopPropagation();
    setDragging({ nodeId, startX: e.clientX, startY: e.clientY });
  };

  const handleMouseMove = useCallback((e) => {
    if (canvasRef.current) {
      const rect = canvasRef.current.getBoundingClientRect();
      setMousePos({ x: e.clientX - rect.left, y: e.clientY - rect.top });
    }

    if (!dragging) return;
    
    const deltaX = e.clientX - dragging.startX;
    const deltaY = e.clientY - dragging.startY;

    setNodes(prev => prev.map(n => 
      n.id === dragging.nodeId 
        ? { ...n, x: n.x + deltaX, y: n.y + deltaY }
        : n
    ));
    setDragging({ ...dragging, startX: e.clientX, startY: e.clientY });
  }, [dragging]);

  const handleMouseUp = () => {
    setDragging(null);
  };

  const startConnection = (nodeId, e) => {
    e.stopPropagation();
    setConnecting(nodeId);
  };

  const completeConnection = (toId, e) => {
    e.stopPropagation();
    if (connecting && connecting !== toId) {
      const exists = connections.find(c => c.from === connecting && c.to === toId);
      if (!exists) {
        setConnections([...connections, { from: connecting, to: toId }]);
      }
    }
    setConnecting(null);
  };

  const generateImage = async (prompt) => {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 512;
    const ctx = canvas.getContext('2d');
    
    const hash = prompt.split('').reduce((acc, char) => acc + char.charCodeAt(0), 0);
    const hue1 = hash % 360;
    const hue2 = (hash * 7) % 360;
    
    const gradient = ctx.createLinearGradient(0, 0, 512, 512);
    gradient.addColorStop(0, `hsl(${hue1}, 70%, 50%)`);
    gradient.addColorStop(1, `hsl(${hue2}, 70%, 30%)`);
    
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, 512, 512);
    
    ctx.fillStyle = 'rgba(255, 255, 255, 0.1)';
    for (let i = 0; i < 20; i++) {
      const x = (hash * (i + 1) * 17) % 512;
      const y = (hash * (i + 1) * 23) % 512;
      const size = 20 + (hash * (i + 1)) % 50;
      ctx.beginPath();
      ctx.arc(x, y, size, 0, Math.PI * 2);
      ctx.fill();
    }
    
    ctx.fillStyle = 'rgba(255, 255, 255, 0.9)';
    ctx.font = 'bold 24px Arial';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const words = prompt.split(' ').slice(0, 3).join(' ');
    ctx.fillText(words, 256, 256);
    
    return canvas.toDataURL();
  };

  const generateAudio = async (text) => {
    return new Promise((resolve) => {
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.rate = 1.0;
      utterance.pitch = 1.0;
      utterance.volume = 1.0;
      
      utterance.onend = () => {
        resolve({ type: 'audio', text: text, status: 'Audio completed' });
      };
      
      window.speechSynthesis.speak(utterance);
      resolve({ type: 'audio', text: text, status: 'Playing audio...' });
    });
  };

  const generateContent = async (node, context = '') => {
    if (node.type === 'INPUT') {
      return { type: 'text', content: node.prompt || 'User input' };
    }

    if (node.type === 'OUTPUT') {
      return context || { type: 'text', content: 'No input received' };
    }

    const contextText = typeof context === 'object' && context.content ? context.content : context;
    const fullPrompt = contextText ? `${contextText}\n\n${node.prompt}` : node.prompt;
    
    try {
      if (node.type === 'IMAGE') {
        const imageUrl = await generateImage(fullPrompt);
        return { 
          type: 'image', 
          content: fullPrompt,
          imageUrl: imageUrl,
          description: `Generated image for: ${fullPrompt.substring(0, 50)}...`
        };
      }
      
      if (node.type === 'AUDIO') {
        const audioResult = await generateAudio(fullPrompt);
        return {
          type: 'audio',
          content: fullPrompt,
          status: audioResult.status,
          description: `Audio narration of: ${fullPrompt.substring(0, 50)}...`
        };
      }
      
      if (node.type === 'VIDEO') {
        const imageUrl = await generateImage(fullPrompt);
        await generateAudio(fullPrompt);
        return {
          type: 'video',
          content: fullPrompt,
          imageUrl: imageUrl,
          description: `Video: Image + Audio for: ${fullPrompt.substring(0, 50)}...`,
          status: 'Video generated (image + audio)'
        };
      }

      const response = await fetch('https://api.anthropic.com/v1/messages', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          model: 'claude-sonnet-4-20250514',
          max_tokens: 1000,
          messages: [{ 
            role: 'user', 
            content: node.type === 'TEXT' 
              ? `Write a short story segment: ${fullPrompt}`
              : `Create content for: ${fullPrompt}`
          }]
        })
      });

      const data = await response.json();
      const textContent = data.content.map(item => item.text || '').join('\n');
      return { type: 'text', content: textContent };
    } catch (error) {
      return { type: 'error', content: `Error: ${error.message}` };
    }
  };

  const runWorkflow = async () => {
    setIsRunning(true);
    const processed = new Set();
    const nodeOutputs = {};

    const adjacency = {};
    nodes.forEach(n => adjacency[n.id] = []);
    connections.forEach(c => {
      if (!adjacency[c.from]) adjacency[c.from] = [];
      adjacency[c.from].push(c.to);
    });

    const inputNodes = nodes.filter(n => 
      !connections.some(c => c.to === n.id)
    );

    const processNode = async (nodeId, context = '') => {
      if (processed.has(nodeId)) return nodeOutputs[nodeId];
      
      const node = nodes.find(n => n.id === nodeId);
      if (!node) return '';

      processed.add(nodeId);
      
      const output = await generateContent(node, context);
      nodeOutputs[nodeId] = output;
      
      setNodes(prev => prev.map(n => 
        n.id === nodeId ? { ...n, output } : n
      ));

      const connectedNodes = adjacency[nodeId] || [];
      for (const nextId of connectedNodes) {
        await processNode(nextId, output);
      }

      return output;
    };

    for (const node of inputNodes) {
      await processNode(node.id);
    }

    setIsRunning(false);
  };

  React.useEffect(() => {
    document.addEventListener('mousemove', handleMouseMove);
    document.addEventListener('mouseup', handleMouseUp);
    
    return () => {
      document.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('mouseup', handleMouseUp);
    };
  }, [dragging, handleMouseMove]);

  const getNodeCenter = (node) => ({
    x: node.x + 125,
    y: node.y + 60
  });

  const renderNodeOutput = (node) => {
    if (!node.output) return null;

    const output = node.output;

    if (output.type === 'image') {
      return (
        <div className="mt-2">
          <img src={output.imageUrl} alt="Generated" className="w-full rounded border border-gray-600" />
          <p className="text-xs text-gray-400 mt-1">{output.description}</p>
        </div>
      );
    }

    if (output.type === 'audio') {
      return (
        <div className="mt-2 p-2 bg-gray-700 rounded">
          <div className="flex items-center gap-2 mb-1">
            <Music size={14} className="text-yellow-400" />
            <span className="text-xs font-medium text-yellow-400">{output.status}</span>
          </div>
          <p className="text-xs text-gray-300">{output.description}</p>
        </div>
      );
    }

    if (output.type === 'video') {
      return (
        <div className="mt-2">
          <img src={output.imageUrl} alt="Video frame" className="w-full rounded border border-gray-600" />
          <div className="flex items-center gap-2 mt-1 p-1 bg-gray-700 rounded">
            <Video size={12} className="text-red-400" />
            <span className="text-xs text-red-400">{output.status}</span>
          </div>
          <p className="text-xs text-gray-400 mt-1">{output.description}</p>
        </div>
      );
    }

    if (output.type === 'text' || output.content) {
      return (
        <div className="mt-2 p-2 bg-gray-700 rounded text-xs max-h-24 overflow-y-auto">
          <div className="font-medium text-green-400 mb-1">Output:</div>
          <div className="text-gray-300">{output.content || output}</div>
        </div>
      );
    }

    return null;
  };

  return (
    <div className="w-full h-screen bg-gray-900 text-white flex flex-col">
      <div className="bg-gray-800 p-4 border-b border-gray-700 flex items-center gap-2 flex-wrap">
        <button
          onClick={runWorkflow}
          disabled={isRunning}
          className="flex items-center gap-2 px-4 py-2 bg-green-600 hover:bg-green-700 disabled:bg-gray-600 rounded-lg font-medium transition-colors"
        >
          <Play size={18} />
          {isRunning ? 'Running...' : 'Run Workflow'}
        </button>
        
        <div className="h-8 w-px bg-gray-600 mx-2" />
        
        {Object.entries(NODE_TYPES).map(([type, config]) => {
          const Icon = config.icon;
          return (
            <button
              key={type}
              onClick={() => addNode(type)}
              className={`flex items-center gap-2 px-3 py-2 ${config.color} hover:opacity-80 rounded-lg text-sm font-medium transition-opacity`}
            >
              <Icon size={16} />
              {config.label}
            </button>
          );
        })}
      </div>

      <div 
        ref={canvasRef}
        className="flex-1 relative overflow-hidden bg-gray-900"
        style={{ 
          backgroundImage: 'radial-gradient(circle, #374151 1px, transparent 1px)',
          backgroundSize: '20px 20px'
        }}
      >
        <svg className="absolute inset-0 pointer-events-none" style={{ zIndex: 1 }}>
          {connections.map((conn, idx) => {
            const fromNode = nodes.find(n => n.id === conn.from);
            const toNode = nodes.find(n => n.id === conn.to);
            if (!fromNode || !toNode) return null;

            const from = getNodeCenter(fromNode);
            const to = getNodeCenter(toNode);

            return (
              <line
                key={idx}
                x1={from.x}
                y1={from.y}
                x2={to.x}
                y2={to.y}
                stroke="#60a5fa"
                strokeWidth="2"
                markerEnd="url(#arrowhead)"
              />
            );
          })}
          
          {connecting && (
            <line
              x1={getNodeCenter(nodes.find(n => n.id === connecting)).x}
              y1={getNodeCenter(nodes.find(n => n.id === connecting)).y}
              x2={mousePos.x}
              y2={mousePos.y}
              stroke="#22c55e"
              strokeWidth="3"
              strokeDasharray="5,5"
              markerEnd="url(#arrowhead-active)"
            />
          )}
          
          <defs>
            <marker
              id="arrowhead"
              markerWidth="10"
              markerHeight="10"
              refX="9"
              refY="3"
              orient="auto"
            >
              <polygon points="0 0, 10 3, 0 6" fill="#60a5fa" />
            </marker>
            <marker
              id="arrowhead-active"
              markerWidth="10"
              markerHeight="10"
              refX="9"
              refY="3"
              orient="auto"
            >
              <polygon points="0 0, 10 3, 0 6" fill="#22c55e" />
            </marker>
          </defs>
        </svg>

        {nodes.map(node => {
          const config = NODE_TYPES[node.type];
          const Icon = config.icon;
          
          return (
            <div
              key={node.id}
              style={{ 
                left: node.x, 
                top: node.y,
                zIndex: selectedNode?.id === node.id ? 10 : 2
              }}
              className={`absolute w-64 bg-gray-800 rounded-lg shadow-lg border-2 ${
                selectedNode?.id === node.id ? 'border-blue-500' : 'border-gray-700'
              }`}
              onMouseDown={(e) => handleMouseDown(e, node.id)}
              onClick={(e) => {
                e.stopPropagation();
                openNodeSettings(node, e);
              }}
            >
              <div className={`${config.color} px-3 py-2 rounded-t-lg flex items-center justify-between cursor-move`}>
                <div className="flex items-center gap-2">
                  <Icon size={18} />
                  <span className="font-medium text-sm">{config.label}</span>
                </div>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    deleteNode(node.id);
                  }}
                  className="hover:bg-white/20 p-1 rounded transition-colors"
                >
                  <Trash2 size={14} />
                </button>
              </div>

              <div className="p-3">
                {node.type === 'INPUT' ? (
                  <textarea
                    value={node.prompt}
                    onChange={(e) => {
                      e.stopPropagation();
                      updateNodePrompt(node.id, e.target.value);
                    }}
                    placeholder="Enter your input here..."
                    className="w-full px-2 py-1 bg-gray-700 border border-gray-600 rounded text-sm resize-none"
                    rows="3"
                    onClick={(e) => e.stopPropagation()}
                  />
                ) : node.type === 'OUTPUT' ? (
                  <div className="text-sm text-gray-300">
                    <div className="font-medium mb-1">Final Output:</div>
                    {node.output ? (
                      renderNodeOutput(node)
                    ) : (
                      <div className="text-gray-500 italic">Run workflow to see output</div>
                    )}
                  </div>
                ) : (
                  <>
                    <textarea
                      value={node.prompt}
                      onChange={(e) => {
                        e.stopPropagation();
                        updateNodePrompt(node.id, e.target.value);
                      }}
                      placeholder="Enter prompt..."
                      className="w-full px-2 py-1 bg-gray-700 border border-gray-600 rounded text-sm mb-2 resize-none"
                      rows="2"
                      onClick={(e) => e.stopPropagation()}
                    />
                    
                    {renderNodeOutput(node)}
                  </>
                )}
              </div>

              <div className="flex justify-between px-3 pb-2">
                <button
                  onClick={(e) => completeConnection(node.id, e)}
                  className="w-3 h-3 bg-blue-500 rounded-full hover:scale-125 transition-transform"
                  title="Input"
                />
                <button
                  onClick={(e) => startConnection(node.id, e)}
                  className="w-3 h-3 bg-green-500 rounded-full hover:scale-125 transition-transform"
                  title="Output"
                />
              </div>
            </div>
          );
        })}
      </div>

      {showSettings && selectedNode && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50" onClick={() => setShowSettings(false)}>
          <div className="bg-gray-800 rounded-lg shadow-2xl w-full max-w-2xl max-h-[80vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
            <div className={`${NODE_TYPES[selectedNode.type].color} px-6 py-4 rounded-t-lg flex items-center justify-between`}>
              <div className="flex items-center gap-3">
                {React.createElement(NODE_TYPES[selectedNode.type].icon, { size: 24 })}
                <h2 className="text-xl font-bold">{NODE_TYPES[selectedNode.type].label} Settings</h2>
              </div>
              <button
                onClick={() => setShowSettings(false)}
                className="hover:bg-white/20 p-2 rounded transition-colors"
              >
                ✕
              </button>
            </div>

            <div className="p-6 space-y-6">
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">Prompt/Instructions</label>
                <textarea
                  value={selectedNode.prompt}
                  onChange={(e) => updateNodePrompt(selectedNode.id, e.target.value)}
                  placeholder="Enter your prompt..."
                  className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded text-white resize-none"
                  rows="5"
                />
              </div>

              {selectedNode.output && (
                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-2">Current Output</label>
                  <div className="p-3 bg-gray-700 rounded border border-gray-600 max-h-96 overflow-y-auto">
                    {renderNodeOutput(selectedNode)}
                  </div>
                </div>
              )}

              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">Connections</label>
                <div className="space-y-2">
                  <div className="flex items-center gap-2 text-sm">
                    <div className="w-3 h-3 bg-blue-500 rounded-full"></div>
                    <span className="text-gray-400">Inputs: </span>
                    <span className="text-white">{connections.filter(c => c.to === selectedNode.id).length}</span>
                  </div>
                  <div className="flex items-center gap-2 text-sm">
                    <div className="w-3 h-3 bg-green-500 rounded-full"></div>
                    <span className="text-gray-400">Outputs: </span>
                    <span className="text-white">{connections.filter(c => c.from === selectedNode.id).length}</span>
                  </div>
                </div>
              </div>
            </div>

            <div className="px-6 py-4 bg-gray-750 border-t border-gray-700 flex justify-between items-center rounded-b-lg">
              <button
                onClick={() => {
                  deleteNode(selectedNode.id);
                  setShowSettings(false);
                }}
                className="px-4 py-2 bg-red-600 hover:bg-red-700 rounded-lg font-medium transition-colors flex items-center gap-2"
              >
                <Trash2 size={16} />
                Delete Node
              </button>
              <button
                onClick={() => setShowSettings(false)}
                className="px-6 py-2 bg-blue-600 hover:bg-blue-700 rounded-lg font-medium transition-colors"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}