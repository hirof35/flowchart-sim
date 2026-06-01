import React, { useState, useEffect, useCallback } from 'react';
import { ReactFlow, Background, Controls } from '@xyflow/react';
import type { Node as ReactFlowNode, Edge as ReactFlowEdge } from '@xyflow/react'; 
// 👆 先頭に「type」をつけることでエラーが解消されます

import '@xyflow/react/dist/style.css';

// ==========================================
// 1. 型定義 (Types)
// ==========================================
export type NodeType = 'Start' | 'Process' | 'Condition' | 'End';

export interface FlowNode {
  id: string;
  type: NodeType;
  label: string;
  position: { x: number; y: number }; // UI配置用の座標
  execute?: (context: any) => { nextEdgeId?: string; updatedContext: any };
}

export interface FlowEdge {
  id: string;
  fromNodeId: string;
  toNodeId: string;
  conditionValue?: boolean; // Conditionノードの分岐判定用 (true/false)
}

export interface SimulationState {
  currentNodeId: string | null;
  context: Record<string, any>;
  isRunning: boolean;
  isCompleted: boolean;
}

// ==========================================
// 2. シミュレーターコアロジック (Engine)
// ==========================================
export class FlowChartSimulator {
  private nodes: Map<string, FlowNode> = new Map();
  private edges: FlowEdge[] = [];
  private state: SimulationState;

  constructor(nodes: FlowNode[], edges: FlowEdge[], initialContext: Record<string, any> = {}) {
    nodes.forEach(node => this.nodes.set(node.id, node));
    this.edges = edges;
    
    const startNode = nodes.find(n => n.type === 'Start');

    this.state = {
      currentNodeId: startNode ? startNode.id : null,
      context: initialContext,
      isRunning: false,
      isCompleted: false
    };
  }

  public getState(): SimulationState {
    return { ...this.state };
  }

  // 1ステップ進める
  public nextStep(): SimulationState {
    if (this.state.isCompleted || !this.state.currentNodeId) {
      this.state.isRunning = false;
      this.state.isCompleted = true;
      return this.state;
    }

    const currentNode = this.nodes.get(this.state.currentNodeId);
    if (!currentNode) {
      throw new Error(`Node not found: ${this.state.currentNodeId}`);
    }

    // 1. ノードに定義された処理（関数）を実行
    if (currentNode.execute) {
      const result = currentNode.execute(this.state.context);
      this.state.context = result.updatedContext;
    }

    // 2. ゴールに到達したか判定
    if (currentNode.type === 'End') {
      this.state.isCompleted = true;
      this.state.isRunning = false;
      this.state.currentNodeId = null;
      return this.state;
    }

    // 3. 次に進むべきノード（エッジ）を探索
    const outboundEdges = this.edges.filter(e => e.fromNodeId === currentNode.id);
    let nextNodeId: string | null = null;

    if (currentNode.type === 'Condition') {
      // 条件分岐の場合、直前の処理がコンテキストに格納した判定フラグ (__lastResult) を見る
      const lastCalculationResult = this.state.context.__lastResult;
      const matchingEdge = outboundEdges.find(e => e.conditionValue === lastCalculationResult);
      nextNodeId = matchingEdge ? matchingEdge.toNodeId : null;
    } else {
      // 通常ノードは1つ目の線を追う
      nextNodeId = outboundEdges.length > 0 ? outboundEdges[0].toNodeId : null;
    }

    if (!nextNodeId) {
      this.state.isCompleted = true;
      this.state.isRunning = false;
    } else {
      this.state.currentNodeId = nextNodeId;
    }

    return this.state;
  }

  // 非同期の自動実行用ループ
  public async run(intervalMs: number = 800, onStep?: (state: SimulationState) => void) {
    this.state.isRunning = true;
    while (this.state.isRunning && !this.state.isCompleted) {
      this.nextStep();
      if (onStep) onStep(this.getState());
      await new Promise(resolve => setTimeout(resolve, intervalMs));
    }
  }

  // 最初からやり直すリセット機能
  public reset(initialContext: Record<string, any> = {}, nodes: FlowNode[]) {
    const startNode = nodes.find(n => n.type === 'Start');
    this.state = {
      currentNodeId: startNode ? startNode.id : null,
      context: initialContext,
      isRunning: false,
      isCompleted: false
    };
  }
}

// ==========================================
// 3. データ定義 (フローチャートの構造設定)
// ==========================================
const flowchartNodes: FlowNode[] = [
  { id: 'n1', type: 'Start', label: '🚀 開始', position: { x: 250, y: 30 } },
  { 
    id: 'n2', 
    type: 'Process', 
    label: 'カウントに +1 する', 
    position: { x: 250, y: 150 },
    execute: (ctx) => ({ updatedContext: { ...ctx, count: (ctx.count || 0) + 1 } }) 
  },
  { 
    id: 'n3', 
    type: 'Condition', 
    label: 'カウント >= 3 か？', 
    position: { x: 250, y: 280 },
    execute: (ctx) => ({ updatedContext: { ...ctx, __lastResult: ctx.count >= 3 } })
  },
  { id: 'n4', type: 'End', label: '🏁 終了', position: { x: 250, y: 430 } }
];

const flowchartEdges: FlowEdge[] = [
  { id: 'e1', fromNodeId: 'n1', toNodeId: 'n2' },
  { id: 'e2', fromNodeId: 'n2', toNodeId: 'n3' },
  { id: 'e3', fromNodeId: 'n3', toNodeId: 'n4', conditionValue: true },  // Yesルート
  { id: 'e4', fromNodeId: 'n3', toNodeId: 'n2', conditionValue: false } // Noルート (ループ)
];

// ==========================================
// 4. メイン UI コンポーネント
// ==========================================
export default function App() {
  // シミュレーターインスタンスの初期化
  const [simulator] = useState(() => new FlowChartSimulator(flowchartNodes, flowchartEdges, { count: 0 }));
  
  // React Flow表示用のステート
  const [nodes, setNodes] = useState<ReactFlowNode[]>([]);
  const [edges, setEdges] = useState<ReactFlowEdge[]>([]);
  const [simState, setSimState] = useState(simulator.getState());

  // シミュレーターの内部状態を画面（React Flow）に反映する関数
  const syncUiWithSimulator = useCallback(() => {
    const currentState = simulator.getState();
    setSimState(currentState);

    // 1. ノードデータの同期と動的スタイリング
    const uiNodes: ReactFlowNode[] = flowchartNodes.map((node) => {
      const isActive = currentState.currentNodeId === node.id;
      
      // 特定のノードに動的なテキスト（カウント数）を追加
      let displayLabel = node.label;
      if (node.id === 'n2' && currentState.context.count !== undefined) {
        displayLabel = `${node.label} (現在: ${currentState.context.count})`;
      }

      return {
        id: node.id,
        position: node.position,
        data: { label: displayLabel },
        style: {
          background: isActive ? '#ff4757' : '#ffffff',
          color: isActive ? '#ffffff' : '#2f3640',
          border: isActive ? '3px solid #ff6b81' : '1px solid #718093',
          boxShadow: isActive ? '0px 0px 15px rgba(255, 71, 87, 0.6)' : 'none',
          borderRadius: node.type === 'Condition' ? '12px' : '6px',
          fontWeight: isActive ? 'bold' : 'normal',
          padding: '10px 15px',
          width: 180,
          textAlign: 'center',
          transition: 'all 0.2s ease',
        },
      };
    });

    // 2. エッジ（線）の同期と動的アニメーション
    const uiEdges: ReactFlowEdge[] = flowchartEdges.map((edge) => {
      // 現在アクティブなノードから伸びる線をアニメーションさせる
      const isPathActive = currentState.isRunning && currentState.currentNodeId === edge.fromNodeId;

      return {
        id: edge.id,
        source: edge.fromNodeId,
        target: edge.toNodeId,
        animated: isPathActive,
        label: edge.conditionValue !== undefined ? (edge.conditionValue ? 'Yes' : 'No') : undefined,
        style: { 
          stroke: isPathActive ? '#ff4757' : '#718093',
          strokeWidth: isPathActive ? 3 : 1.5 
        },
        labelStyle: { fill: '#2f3640', fontWeight: 'bold' }
      };
    });

    setNodes(uiNodes);
    setEdges(uiEdges);
  }, [simulator]);

  // 初回レンダリング時にUIを同期
  useEffect(() => {
    syncUiWithSimulator();
  }, [syncUiWithSimulator]);

  // ハンドラー: 1ステップ進める
  const handleNextStep = () => {
    simulator.nextStep();
    syncUiWithSimulator();
  };

  // ハンドラー: 自動実行
  const handleAutoRun = async () => {
    await simulator.run(800, () => {
      syncUiWithSimulator();
    });
  };

  // ハンドラー: リセット
  const handleReset = () => {
    simulator.reset({ count: 0 }, flowchartNodes);
    syncUiWithSimulator();
  };

  return (
    <div style={{ width: '100vw', height: '100vh', display: 'flex', flexDirection: 'column', fontFamily: 'sans-serif' }}>
      
      {/* 上部コントロールバー */}
      <div style={{ padding: '15px 20px', background: '#2f3640', color: '#f5f6fa', display: 'flex', gap: '20px', alignItems: 'center', boxShadow: '0 2px 5px rgba(0,0,0,0.2)', zIndex: 10 }}>
        <h3 style={{ margin: 0, fontSize: '18px', letterSpacing: '0.5px' }}>フローチャート・シミュレーター</h3>
        
        <div style={{ display: 'flex', gap: '10px' }}>
          <button onClick={handleNextStep} disabled={simState.isCompleted || simState.isRunning} style={{ ...buttonStyle, backgroundColor: '#3498db' }}>
            🐾 1ステップ進める
          </button>
          <button onClick={handleAutoRun} disabled={simState.isRunning || simState.isCompleted} style={{ ...buttonStyle, backgroundColor: '#2ecc71' }}>
            ⚡ 自動実行
          </button>
          <button onClick={handleReset} style={{ ...buttonStyle, backgroundColor: '#e74c3c' }}>
            🔄 リセット
          </button>
        </div>

        <div style={{ marginLeft: 'auto', display: 'flex', gap: '20px', fontSize: '14px' }}>
          <div>
            <span style={{ color: '#dcdde1' }}>変数データ (Context):</span>{' '}
            <code style={{ background: '#3f48cc', padding: '3px 8px', borderRadius: '4px', color: '#fff' }}>
              {JSON.stringify(simState.context)}
            </code>
          </div>
          <div>
            <span style={{ color: '#dcdde1' }}>ステータス:</span>{' '}
            <span style={{ fontWeight: 'bold', color: simState.isCompleted ? '#2ecc71' : simState.isRunning ? '#f1c40f' : '#3498db' }}>
              {simState.isCompleted ? '✅ 完了' : simState.isRunning ? 'Running...' : '待機中'}
            </span>
          </div>
        </div>
      </div>

      {/* フローチャート描画メインエリア */}
      <div style={{ flexGrow: 1, backgroundColor: '#f5f6fa' }}>
        <ReactFlow nodes={nodes} edges={edges} fitView>
          <Background color="#ccc" gap={18} size={1} />
          <Controls />
        </ReactFlow>
      </div>
    </div>
  );
}

// ボタン共通スタイル
const buttonStyle: React.CSSProperties = {
  padding: '8px 16px',
  fontSize: '13px',
  fontWeight: 'bold',
  color: '#fff',
  border: 'none',
  borderRadius: '4px',
  cursor: 'pointer',
  transition: 'opacity 0.2s',
  opacity: 1,
};