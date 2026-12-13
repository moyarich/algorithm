import { SlidingWindowGame } from "./components/SlidingWindowGame/SlidingWindowGame.js";
import type { ComponentPropsWithoutRef, ReactNode } from "react";
import { MermaidDiagram } from "./components/MermaidDiagram/MermaidDiagram.js";
import { PreviewCodeEditor } from "@/ui/PreviewCodeEditor/index.js";
import { PreviewCode } from "@/ui/PreviewCode/index.js";
import { BookOpen } from "lucide-react";
import { MDXProvider } from "@mdx-js/react";
import { DocumentationLink } from "@moyarich/moyaforge/headless";
import { CodeBlock } from "@/ui/CodeBlock/index.js";
import { CodeGroup, CodeTab } from "@/ui/CodeGroup/index.js";
import { Card } from "@/ui/Card/index.js";
import { CustomBlock } from "@/ui/CustomBlock/index.js";
import { CoursePythonTrace } from "./course-examples/CoursePythonTrace.js";
import { IceCreamCombinations } from "./components/GrowthSimulator/IceCreamCombinations.js";
import { GrowthSimulator } from "./components/GrowthSimulator/GrowthSimulator.js";
import { RecursionSimulator } from "./components/RecursionSimulator/RecursionSimulator.js";
import { LinkedListSimulator } from "./components/LinkedListSimulator/LinkedListSimulator.js";
import { SequenceSimulator, HeapSimulator } from "./components/DataStructureSimulator/DataStructureSimulator.js";
import { CourseExercise } from "./components/CourseExercise/CourseExercise.js";
import { GraphAlgorithmsSimulator } from "./components/GraphAlgorithmsSimulator/GraphAlgorithmsSimulator.js";
import { RecursionExamples } from "./components/RecursionExamples/RecursionExamples.js";
import { RecursiveTreeSimulator } from "./components/RecursionExamples/RecursiveTreeSimulator.js";
import { LinkedListOperations } from "./components/LinkedListOperations/LinkedListOperations.js";
import { ListStructureSimulator } from "./components/LinkedListOperations/ListStructureSimulator.js";
import { LinkedListAssessment } from "./components/LinkedListOperations/LinkedListAssessment.js";
import { StackPatternSimulator } from "./components/DataStructureSimulator/StackPatternSimulator.js";
import { QueuePatternSimulator } from "./components/DataStructureSimulator/QueuePatternSimulator.js";
import { NestedTraversalSimulator } from "./components/DataStructureSimulator/NestedTraversalSimulator.js";
import { PriorityQueueSimulator } from "./components/DataStructureSimulator/PriorityQueueSimulator.js";
import { HeapStructureSimulator } from "./components/DataStructureSimulator/HeapStructureSimulator.js";
import { TreeDfsSimulator } from "./components/TraversalSimulator/TreeDfsSimulator.js";
import { TreePathSimulator } from "./components/TraversalSimulator/TreePathSimulator.js";
import { TreeLearningSimulator } from "./components/TraversalSimulator/TreeLearningSimulator.js";
import { TreeStructureExamples } from "./components/TraversalSimulator/TreeStructureExamples.js";
import { TreeBfsSimulator } from "./components/TraversalSimulator/TreeBfsSimulator.js";
import { BstSimulator } from "./components/TraversalSimulator/BstSimulator.js";
import { TreeOrderAssessment } from "./components/TraversalSimulator/TreeOrderAssessment.js";
import { GraphRepresentationSimulator } from "./components/GraphRepresentationSimulator/GraphRepresentationSimulator.js";
import { GraphWalkSimulator } from "./components/GraphRepresentationSimulator/GraphWalkSimulator.js";
import { GridGraphSimulator } from "./components/GraphRepresentationSimulator/GridGraphSimulator.js";
import { GraphAssessment } from "./components/GraphRepresentationSimulator/GraphAssessment.js";
import { GreedyDecisionSimulator } from "./components/DesignSimulator/GreedyDecisionSimulator.js";
import { IntervalSimulator } from "./components/DesignSimulator/IntervalSimulator.js";
import { KnapsackSimulator } from "./components/DesignSimulator/KnapsackSimulator.js";
import { BacktrackingSimulator } from "./components/DesignSimulator/BacktrackingSimulator.js";
import { MemoSimulator } from "./components/DesignSimulator/MemoSimulator.js";
import { TabulationSimulator } from "./components/DesignSimulator/TabulationSimulator.js";
import { MatrixSimulator } from "./components/DesignSimulator/MatrixSimulator.js";

function ResponsiveTable(props: ComponentPropsWithoutRef<"table">) {
  return (
    <div className="course-table-scroll" tabIndex={0} role="region" aria-label="Scrollable table">
      <table {...props} />
    </div>
  );
}

const components = {
  SlidingWindowGame,
  MermaidDiagram,
  MatrixSimulator,
  TabulationSimulator,
  MemoSimulator,
  BacktrackingSimulator,
  KnapsackSimulator,
  IntervalSimulator,
  GreedyDecisionSimulator,
  GraphAssessment,
  GridGraphSimulator,
  GraphWalkSimulator,
  GraphRepresentationSimulator,
  TreeOrderAssessment,
  BstSimulator,
  TreeBfsSimulator,
  TreeStructureExamples,
  TreeLearningSimulator,
  TreePathSimulator,
  TreeDfsSimulator,
  HeapStructureSimulator,
  PriorityQueueSimulator,
  NestedTraversalSimulator,
  QueuePatternSimulator,
  StackPatternSimulator,
  LinkedListAssessment,
  ListStructureSimulator,
  LinkedListOperations,
  RecursiveTreeSimulator,
  RecursionExamples,
  GraphAlgorithmsSimulator,
  GrowthSimulator,
  IceCreamCombinations,
  CourseExercise,
  SequenceSimulator,
  HeapSimulator,
  RecursionSimulator,
  LinkedListSimulator,
  PythonTrace: CoursePythonTrace,
  PreviewCode,
  PreviewCodeEditor,
  a: DocumentationLink,
  BookOpen,
  pre: CodeBlock,
  table: ResponsiveTable,
  CodeBlock,
  CodeGroup,
  CodeTab,
  CustomBlock,
  Card,
};

export function PlaygroundMdxProvider({ children }: { children: ReactNode }) {
  return <MDXProvider components={components}>{children}</MDXProvider>;
}
