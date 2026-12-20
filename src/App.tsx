import { HashRouter, Navigate, Route, Routes } from 'react-router-dom';
import { CelebrationProvider } from './components/CelebrationProvider';
import Layout from './components/Layout';
import Knowledge from './pages/Knowledge';
import KnowledgeLesson from './pages/KnowledgeLesson';
import Learn from './pages/Learn';
import Library from './pages/Library';
import Arena from './pages/Arena';
import Parent from './pages/Parent';
import PetHome from './pages/PetHome';
import Play from './pages/Play';
import Review from './pages/Review';
import Today from './pages/Today';

export default function App() {
  return (
    <CelebrationProvider>
      <HashRouter>
        <Routes>
          <Route element={<Layout />}>
            <Route path="/" element={<Today />} />
            <Route path="/learn/:id" element={<Learn />} />
            <Route path="/review" element={<Review />} />
            <Route path="/library" element={<Library />} />
            <Route path="/knowledge" element={<Knowledge />} />
            <Route path="/knowledge/:id" element={<KnowledgeLesson />} />
            <Route path="/play" element={<Play />} />
            <Route path="/arena" element={<Arena />} />
            <Route path="/parent" element={<Parent />} />
            <Route path="/pet" element={<PetHome />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Route>
        </Routes>
      </HashRouter>
    </CelebrationProvider>
  );
}
