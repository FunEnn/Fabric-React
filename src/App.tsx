import { Canvas } from './components/Canvas';
import { Toolbar } from './components/Toolbar';
import { PropertyPanel } from './components/PropertyPanel';
import './App.css';

function App() {
  return (
    <div className="editor-layout">
      <Toolbar />
      <Canvas />
      <PropertyPanel />
    </div>
  );
}

export default App;
