
"use client";

import { useState, useRef, useTransition, useCallback, useEffect } from "react";
import { suggestChartType } from "@/ai/flows/suggest-chart-type";
import { MermaidRenderer } from "@/components/mermaid-renderer";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { CheckCircle2, ClipboardCopy, Download, Sparkles, XCircle, ZoomIn, Ratio, Undo2, Redo2, Type, Palette, CaseSensitive, HelpCircle } from "lucide-react";
import { Skeleton } from "./ui/skeleton";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Slider } from "@/components/ui/slider";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "./ui/table";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "./ui/sheet";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import jsPDF from "jspdf";


const defaultChart = `graph TD
    A[Start] --> B{Is it?};
    B -- Yes --> C[OK];
    C --> D[End];
    B -- No --> E[Find out];
    E --> B;`;

type HistoryState = {
  code: string;
  cursor: number | null;
};
    
export function ChartEditor() {
  const [code, setCode] = useState(defaultChart);
  const [aiPrompt, setAiPrompt] = useState("");
  const [isValid, setIsValid] = useState<boolean | null>(true);
  const { toast } = useToast();
  const [isAiPending, startAiTransition] = useTransition();
  const [zoom, setZoom] = useState(1);
  const [aspectRatio, setAspectRatio] = useState("auto");
  const [mermaidTheme, setMermaidTheme] = useState("default");
  const [fontFamily, setFontFamily] = useState("'Inter', sans-serif");
  const [fontSize, setFontSize] = useState(16);

  const previewContainerRef = useRef<HTMLDivElement | null>(null);
  const editorRef = useRef<HTMLTextAreaElement>(null);

  // Undo/Redo state
  const [history, setHistory] = useState<HistoryState[]>([{ code, cursor: 0 }]);
  const [historyIndex, setHistoryIndex] = useState(0);

  useEffect(() => {
    // Add to history when code changes, but not from undo/redo
    if (history[historyIndex].code !== code) {
      const newHistory = history.slice(0, historyIndex + 1);
      newHistory.push({ code, cursor: editorRef.current?.selectionStart ?? null });
      setHistory(newHistory);
      setHistoryIndex(newHistory.length - 1);
    }
  }, [code, history, historyIndex]);

  const canUndo = historyIndex > 0;
  const canRedo = historyIndex < history.length - 1;

  const handleUndo = () => {
    if (canUndo) {
      const newIndex = historyIndex - 1;
      setHistoryIndex(newIndex);
      const previousState = history[newIndex];
      setCode(previousState.code);
      if (editorRef.current && previousState.cursor !== null) {
        setTimeout(() => editorRef.current!.setSelectionRange(previousState.cursor!, previousState.cursor!), 0);
      }
    }
  };
  
  const handleRedo = () => {
    if (canRedo) {
      const newIndex = historyIndex + 1;
      setHistoryIndex(newIndex);
      const nextState = history[newIndex];
      setCode(nextState.code);
       if (editorRef.current && nextState.cursor !== null) {
        setTimeout(() => editorRef.current!.setSelectionRange(nextState.cursor!, nextState.cursor!), 0);
      }
    }
  };
  
  const handleValidation = useCallback((valid: boolean) => {
    setIsValid(valid);
  }, []);
  
  const handleSetPreviewContainer = useCallback((el: HTMLDivElement | null) => {
    previewContainerRef.current = el;
  }, []);

  const handleAiSuggest = () => {
    if (!aiPrompt) {
      toast({
        title: "Prompt is empty",
        description: "Please describe the chart you want to create.",
        variant: "destructive",
      });
      return;
    }

    startAiTransition(async () => {
      try {
        const result = await suggestChartType({ prompt: aiPrompt });
        if (result.suggestion) {
          setCode(result.suggestion);
          toast({
            title: "Suggestion applied!",
            description: "The Mermaid code has been updated.",
          });
        }
      } catch (error) {
        console.error("AI suggestion failed:", error);
        toast({
          title: "AI Suggestion Failed",
          description: "Could not generate a suggestion. Please try again.",
          variant: "destructive",
        });
      }
    });
  };

  const handleDownload = (format: "svg" | "png" | "pdf") => {
    const svgEl = previewContainerRef.current?.querySelector("svg");
    if (!svgEl) {
      toast({ title: "Chart not found", description: "There is no chart to download.", variant: "destructive" });
      return;
    }
    
    const svgClone = svgEl.cloneNode(true) as SVGSVGElement;
    
    const svgData = new XMLSerializer().serializeToString(svgClone);

    if (format === "svg") {
      const blob = new Blob([svgData], { type: "image/svg+xml;charset=utf-8" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = "chart.svg";
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
      return;
    }

    const canvas = document.createElement("canvas");
    const ctx = canvas.getContext("2d");
    const img = new Image();

    const viewBox = svgClone.getAttribute('viewBox');
    let width = svgClone.width.baseVal.value;
    let height = svgClone.height.baseVal.value;
    if (viewBox) {
        const parts = viewBox.split(' ');
        width = parseFloat(parts[2]);
        height = parseFloat(parts[3]);
    }
    
    if (aspectRatio !== "auto") {
      const [w, h] = aspectRatio.split(':').map(Number);
      if (width / height > w/h) {
        height = width * (h/w);
      } else {
        width = height * (w/h);
      }
    }
    
    canvas.width = width * 2;
    canvas.height = height * 2;
    
    img.onload = () => {
      // Get the computed background style from the preview container's parent
      const rendererParent = previewContainerRef.current?.parentElement;
      if (rendererParent) {
          ctx!.fillStyle = window.getComputedStyle(rendererParent).backgroundColor;
          ctx?.fillRect(0, 0, canvas.width, canvas.height);
      }
      ctx?.drawImage(img, 0, 0, canvas.width, canvas.height);
      const imgDataUrl = canvas.toDataURL("image/png");

      if (format === "png") {
          const link = document.createElement("a");
          link.href = imgDataUrl;
          link.download = "chart.png";
          document.body.appendChild(link);
          link.click();
          document.body.removeChild(link);
      }

      if (format === "pdf") {
          const pdf = new jsPDF({
              orientation: width > height ? 'landscape' : 'portrait',
              unit: 'px',
              format: [width, height]
          });
          pdf.addImage(imgDataUrl, 'PNG', 0, 0, width, height);
          pdf.save('chart.pdf');
      }
    };
    img.src = "data:image/svg+xml;base64," + btoa(unescape(encodeURIComponent(svgData)));
  };


  const handleCopyCode = () => {
    navigator.clipboard.writeText(code);
    toast({
      title: "Copied to clipboard!",
    });
  };

  const editorPanel = (
     <div className="flex flex-col gap-4 h-full">
          <Card>
            <CardContent className="p-4">
              <Label htmlFor="ai-prompt" className="font-headline text-lg py-1">AI Chart Suggester</Label>
              <p className="text-sm text-muted-foreground mb-2">Describe any diagram: flowcharts, sequence, gantt, class, and more.</p>
              <div className="flex gap-2">
                <Input
                  id="ai-prompt"
                  value={aiPrompt}
                  onChange={(e) => setAiPrompt(e.target.value)}
                  placeholder="e.g., a flowchart for a login process"
                  disabled={isAiPending}
                />
                <Button onClick={handleAiSuggest} disabled={isAiPending}>
                  {isAiPending ? (
                    <Sparkles className="h-4 w-4 animate-pulse" />
                  ) : (
                    <Sparkles className="h-4 w-4" />
                  )}
                  <span className="sr-only">Suggest</span>
                </Button>
              </div>
            </CardContent>
          </Card>
          <Card className="flex-1 flex flex-col">
            <CardContent className="p-4 flex-1 flex flex-col gap-2">
                <div className="flex justify-between items-center">
                    <Label htmlFor="mermaid-code" className="font-headline text-lg py-1">Mermaid Code</Label>
                    <div className="flex items-center gap-1">
                         {isValid !== null && (
                            isValid ? <CheckCircle2 className="h-5 w-5 text-green-500"/> : <XCircle className="h-5 w-5 text-destructive"/>
                        )}
                        <Button variant="ghost" size="icon" onClick={handleUndo} disabled={!canUndo} title="Undo">
                            <Undo2 className="h-4 w-4"/>
                            <span className="sr-only">Undo</span>
                        </Button>
                         <Button variant="ghost" size="icon" onClick={handleRedo} disabled={!canRedo} title="Redo">
                            <Redo2 className="h-4 w-4"/>
                            <span className="sr-only">Redo</span>
                        </Button>
                        <Button variant="ghost" size="icon" onClick={handleCopyCode} title="Copy code">
                            <ClipboardCopy className="h-4 w-4"/>
                            <span className="sr-only">Copy code</span>
                        </Button>
                        <Sheet>
                          <SheetTrigger asChild>
                             <Button variant="ghost" size="icon" title="Help">
                                <HelpCircle className="h-4 w-4"/>
                                <span className="sr-only">Help</span>
                            </Button>
                          </SheetTrigger>
                          <SheetContent className="w-[400px] sm:w-[540px] overflow-auto">
                            <SheetHeader>
                                <SheetTitle className="font-headline text-lg">Quick Reference</SheetTitle>
                            </SheetHeader>
                            <div className="flex flex-col gap-4 py-4">
                                <div>
                                    <h4 className="font-medium mb-2">Node Shapes</h4>
                                    <Table>
                                        <TableHeader>
                                            <TableRow>
                                                <TableHead>Syntax</TableHead>
                                                <TableHead>Result</TableHead>
                                            </TableRow>
                                        </TableHeader>
                                        <TableBody>
                                            <TableRow>
                                                <TableCell><code className="font-mono">id[text]</code></TableCell>
                                                <TableCell>Rectangle</TableCell>
                                            </TableRow>
                                            <TableRow>
                                                <TableCell><code className="font-mono">id(text)</code></TableCell>
                                                <TableCell>Rounded Rectangle</TableCell>
                                            </TableRow>
                                            <TableRow>
                                                <TableCell><code className="font-mono">id{'{text}'}</code></TableCell>
                                                <TableCell>Rhombus</TableCell>
                                            </TableRow>
                                            <TableRow>
                                                <TableCell><code className="font-mono">id{'>text]'}</code></TableCell>
                                                <TableCell>Asymmetric</TableCell>
                                            </TableRow>
                                            <TableRow>
                                                <TableCell><code className="font-mono">id((text))</code></TableCell>
                                                <TableCell>Circle</TableCell>
                                            </TableRow>
                                             <TableRow>
                                                <TableCell><code className="font-mono">{'id["Line 1<br/>Line 2"]'}</code></TableCell>
                                                <TableCell>Multi-line Text</TableCell>
                                            </TableRow>
                                        </TableBody>
                                    </Table>
                                </div>
                                 <div>
                                    <h4 className="font-medium mb-2">Link Styles</h4>
                                    <Table>
                                        <TableHeader>
                                            <TableRow>
                                                <TableHead>Syntax</TableHead>
                                                <TableHead>Result</TableHead>
                                            </TableRow>
                                        </TableHeader>
                                        <TableBody>
                                            <TableRow>
                                                <TableCell><code className="font-mono">---</code></TableCell>
                                                <TableCell>Solid Line</TableCell>
                                            </TableRow>
                                            <TableRow>
                                                <TableCell><code className="font-mono">--{'>'}</code></TableCell>
                                                <TableCell>Solid Line with Arrow</TableCell>
                                            </TableRow>
                                            <TableRow>
                                                <TableCell><code className="font-mono">-. {'->'}</code></TableCell>
                                                <TableCell>Dashed Line with Arrow</TableCell>
                                            </TableRow>
                                            <TableRow>
                                                <TableCell><code className="font-mono">=={'>'}</code></TableCell>
                                                <TableCell>Thick Line with Arrow</TableCell>
                                            </TableRow>
                                            <TableRow>
                                                <TableCell><code className="font-mono">-- text --{'>'}</code></TableCell>
                                                <TableCell>Line with Text</TableCell>
                                            </TableRow>
                                        </TableBody>
                                    </Table>
                                </div>
                                <div>
                                    <h4 className="font-medium mb-2">Individual Styling</h4>
                                    <Table>
                                        <TableHeader>
                                            <TableRow>
                                                <TableHead>Syntax</TableHead>
                                                <TableHead>Description</TableHead>
                                            </TableRow>
                                        </TableHeader>
                                        <TableBody>
                                            <TableRow>
                                                <TableCell><code className="font-mono">style A fill:#f9f,stroke:#333,stroke-width:4px</code></TableCell>
                                                <TableCell>Styles node 'A' with a purple fill, dark border, and thick border.</TableCell>
                                            </TableRow>
                                            <TableRow>
                                                <TableCell><code className="font-mono">linkStyle 0 stroke:#f00,stroke-width:2px</code></TableCell>
                                                <TableCell>Styles the first arrow (index 0) to be red and thicker.</TableCell>
                                            </TableRow>
                                        </TableBody>
                                    </Table>
                                </div>
                                <div>
                                    <h4 className="font-medium mb-2">Class &amp; Global Styling</h4>
                                    <Table>
                                        <TableHeader>
                                            <TableRow>
                                                <TableHead>Syntax</TableHead>
                                                <TableHead>Description</TableHead>
                                            </TableRow>
                                        </TableHeader>
                                        <TableBody>
                                            <TableRow>
                                                <TableCell><code className="font-mono">classDef myClass fill:#f9f,stroke:#333</code></TableCell>
                                                <TableCell>Defines a class named 'myClass' with specific style properties.</TableCell>
                                            </TableRow>
                                            <TableRow>
                                                 <TableCell><code className="font-mono">class A,B myClass</code></TableCell>
                                                 <TableCell>Applies 'myClass' styles to nodes 'A' and 'B'.</TableCell>
                                            </TableRow>
                                             <TableRow>
                                                <TableCell><code className="font-mono">linkStyle default stroke-width:2px</code></TableCell>
                                                <TableCell>Sets the default stroke width for all links/arrows in the diagram.</TableCell>
                                            </TableRow>
                                        </TableBody>
                                    </Table>
                                </div>
                            </div>
                          </SheetContent>
                        </Sheet>

                    </div>
                </div>
              <Textarea
                id="mermaid-code"
                ref={editorRef}
                value={code}
                onChange={(e) => setCode(e.target.value)}
                className="flex-1 font-mono text-sm resize-none"
                placeholder="Enter Mermaid syntax here..."
              />
            </CardContent>
          </Card>
        </div>
  );

  const previewPanel = (
     <div className="flex flex-col gap-4 h-full">
            <Card className="flex-1 flex flex-col overflow-hidden">
                <CardContent className="p-0 flex-1 flex flex-col">
                    <div className="p-4 flex flex-wrap justify-between items-center gap-4 border-b">
                        <h2 className="font-headline text-lg">Preview</h2>
                         <div className="flex gap-2">
                          <Button variant="outline" size="sm" onClick={() => handleDownload("svg")} disabled={!isValid}>
                              <Download className="h-4 w-4 mr-2" />
                              SVG
                          </Button>
                          <Button variant="outline" size="sm" onClick={() => handleDownload("png")} disabled={!isValid}>
                              <Download className="h-4 w-4 mr-2" />
                              PNG
                          </Button>
                          <Button variant="outline" size="sm" onClick={() => handleDownload("pdf")} disabled={!isValid}>
                              <Download className="h-4 w-4 mr-2" />
                              PDF
                          </Button>
                        </div>
                    </div>
                    <div className="px-6 py-4 border-b grid grid-cols-1 xl:grid-cols-2 gap-6 items-start">
                        <div className="flex flex-col gap-2">
                             <Label className="text-sm flex items-center gap-2 pb-2"><Palette className="h-4 w-4" /> Theme</Label>
                             <Select value={mermaidTheme} onValueChange={setMermaidTheme}>
                                <SelectTrigger><SelectValue/></SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="default">Default</SelectItem>
                                    <SelectItem value="dark">Dark</SelectItem>
                                    <SelectItem value="forest">Forest</SelectItem>
                                    <SelectItem value="neutral">Neutral</SelectItem>
                                    <SelectItem value="handwritten">Handwritten</SelectItem>
                                    <SelectItem value="terminal">Terminal</SelectItem>
                                    <SelectItem value="ocean">Ocean</SelectItem>
                                    <SelectItem value="cinder">Cinder (Dark)</SelectItem>
                                    <SelectItem value="mint">Mint</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>
                        <div className="flex flex-col gap-2">
                             <Label className="text-sm flex items-center gap-2 pb-2"><Type className="h-4 w-4" /> Font</Label>
                             <Select value={fontFamily} onValueChange={setFontFamily}>
                                <SelectTrigger><SelectValue/></SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="'Inter', sans-serif">Inter</SelectItem>
                                    <SelectItem value="'Arial', sans-serif">Arial</SelectItem>
                                    <SelectItem value="'Roboto', sans-serif">Roboto</SelectItem>
                                    <SelectItem value="'Lato', sans-serif">Lato</SelectItem>
                                    <SelectItem value="'Playfair Display', serif">Playfair Display</SelectItem>
                                    <SelectItem value="'Source Code Pro', monospace">Source Code Pro</SelectItem>
                                    <SelectItem value="'Caveat', cursive">Caveat (Handwritten)</SelectItem>
                                    <SelectItem value="'Gaegu', cursive">Gaegu (Handwritten)</SelectItem>
                                    <SelectItem value="'Lobster', cursive">Lobster (Display)</SelectItem>
                                    <SelectItem value="'Dancing Script', cursive">Dancing Script</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>
                        <div className="flex flex-col gap-2">
                             <Label className="text-sm flex items-center gap-2 pb-2"><CaseSensitive className="h-4 w-4" /> Font Size</Label>
                              <div className="flex items-center gap-2">
                                <Slider value={[fontSize]} onValueChange={(v) => setFontSize(v[0])} min={8} max={48} step={1} />
                                <span className="text-sm font-mono w-8 text-right">{fontSize}</span>
                              </div>
                        </div>
                        <div className="flex flex-col gap-2">
                            <Label className="text-sm flex items-center gap-2 pb-2"><Ratio className="h-4 w-4" /> Aspect Ratio</Label>
                            <Select value={aspectRatio} onValueChange={setAspectRatio}>
                                <SelectTrigger><SelectValue /></SelectTrigger>
                                <SelectContent>
                                <SelectItem value="auto">Auto</SelectItem>
                                <SelectItem value="16:9">16:9</SelectItem>
                                <SelectItem value="4:3">4:3</SelectItem>
                                <SelectItem value="1:1">Square</SelectItem>
                                <SelectItem value="9:16">9:16 (Vertical)</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>
                        <div className="flex flex-col gap-2">
                             <Label className="text-sm flex items-center gap-2 pb-2"><ZoomIn className="h-4 w-4" /> Zoom</Label>
                              <div className="flex items-center gap-2">
                                <Slider value={[zoom]} onValueChange={(v) => setZoom(v[0])} min={0.2} max={3} step={0.1} />
                                <span className="text-sm font-mono w-12 text-right">{(zoom * 100).toFixed(0)}%</span>
                              </div>
                        </div>
                    </div>
                    <div className="flex-1 bg-muted/20 relative overflow-hidden">
                        {isAiPending && (
                            <div className="absolute inset-0 bg-background/50 backdrop-blur-sm flex items-center justify-center z-10">
                                <Skeleton className="w-[80%] h-[60%] rounded-lg" />
                            </div>
                        )}
                        <MermaidRenderer
                          code={code}
                          onRender={handleSetPreviewContainer}
                          onValidate={handleValidation}
                          zoom={zoom}
                          aspectRatio={aspectRatio}
                          mermaidTheme={mermaidTheme}
                          fontFamily={fontFamily}
                          fontSize={fontSize}
                        />
                    </div>
                </CardContent>
            </Card>
        </div>
  );

  return (
    <div className="container mx-auto py-4 sm:py-6 lg:py-8 flex-1 flex flex-col overflow-hidden">
        <Tabs defaultValue="both" className="flex-1 flex flex-col h-full">
            <div className="flex justify-center mb-4">
                <TabsList>
                    <TabsTrigger value="editor">Editor</TabsTrigger>
                    <TabsTrigger value="preview">Preview</TabsTrigger>
                    <TabsTrigger value="both">Both</TabsTrigger>
                </TabsList>
            </div>
            <TabsContent value="editor" className="flex-1 overflow-y-auto">
                {editorPanel}
            </TabsContent>
            <TabsContent value="preview" className="flex-1 overflow-y-auto">
                {previewPanel}
            </TabsContent>
            <TabsContent value="both" className="flex-1 flex flex-col overflow-hidden min-h-0">
                 <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 flex-1 min-h-0">
                    <div className="h-full flex flex-col">
                      {editorPanel}
                    </div>
                    <div className="h-full flex flex-col">
                      {previewPanel}
                    </div>
                 </div>
            </TabsContent>
        </Tabs>
    </div>
  );
}

    

    

