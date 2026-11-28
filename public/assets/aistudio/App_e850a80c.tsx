import { BrowserRouter, Routes, Route } from "react-router-dom";
import Home from "./pages/Home";
import LessonPrototype from "./pages/LessonPrototype";
import ModuleLessons from "./pages/ModuleLessons";

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/lessonprototype" element={<LessonPrototype />} />
        <Route path="/module/:moduleCode" element={<ModuleLessons />} />
        <Route path="/module/:moduleCode/lesson/:lessonId" element={<LessonPrototype />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;