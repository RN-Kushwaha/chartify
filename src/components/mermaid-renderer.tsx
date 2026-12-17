
"use client";

import { useEffect, useRef, useState } from "react";
import type mermaid from "mermaid";
import { cn } from "@/lib/utils";

type MermaidRendererProps = {
  code: string;
  onRender: (el: HTMLDivElement | null) => void;
  onValidate: (isValid: boolean) => void;
  zoom?: number;
  aspectRatio?: string;
  mermaidTheme?: string;
  fontFamily?: string;
  fontSize?: number;
};

const handwrittenTheme = {
  fontFamily: '"Caveat", cursive',
  primaryColor: '#fff',
  primaryTextColor: '#000',
  primaryBorderColor: '#000',
  lineColor: '#000',
  secondaryColor: '#eee',
  tertiaryColor: '#ddd',
};

const terminalTheme = {
  background: '#000000',
  fontFamily: "'Source Code Pro', monospace",
  primaryColor: '#1a1a1a',
  primaryTextColor: '#00ff00',
  primaryBorderColor: '#00ff00',
  lineColor: '#00ff00',
  secondaryColor: '#2a2a2a',
  tertiaryColor: '#3a3a3a',
  fontSize: '14px',
};

const oceanTheme = {
  background: '#f0f4f8',
  primaryColor: '#e0f7fa',
  primaryTextColor: '#004d40',
  primaryBorderColor: '#26a69a',
  lineColor: '#00796b',
  secondaryColor: '#b2ebf2',
  tertiaryColor: '#80deea',
};

const cinderTheme = {
  background: '#1c1c1c',
  primaryColor: '#2d2d2d',
  primaryTextColor: '#e0e0e0',
  primaryBorderColor: '#ff8f00',
  lineColor: '#ffb74d',
  secondaryColor: '#424242',
  tertiaryColor: '#616161',
  textColor: '#f5f5f5',
};

const mintTheme = {
    background: '#f5fffa',
    primaryColor: '#e6fffa',
    primaryTextColor: '#004d40',
    primaryBorderColor: '#66cdaa',
    lineColor: '#2e8b57',
    secondaryColor: '#b2dfdb',
    tertiaryColor: '#80cbc4'
};


export function MermaidRenderer({ 
  code, 
  onRender, 
  onValidate, 
  zoom = 1, 
  aspectRatio = 'auto',
  mermaidTheme = 'default',
  fontFamily = "'Inter', sans-serif",
  fontSize = 16
}: MermaidRendererProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [mermaidInstance, setMermaidInstance] = useState<typeof mermaid | null>(
    null
  );
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    import("mermaid").then((m) => {
      setMermaidInstance(m.default);
    });
  }, []);

  useEffect(() => {
    onRender(containerRef.current);
  }, [onRender, containerRef]);

  useEffect(() => {
    if (!mermaidInstance || !containerRef.current) return;

    let effectiveTheme = mermaidTheme;
    let themeVariables = {
      fontSize: `${fontSize}px`,
    };
    
    if (mermaidTheme === 'handwritten') {
      effectiveTheme = 'base';
      themeVariables = { ...themeVariables, ...handwrittenTheme, fontFamily: fontFamily };
    } else if (mermaidTheme === 'terminal') {
      effectiveTheme = 'base';
      themeVariables = { ...themeVariables, ...terminalTheme };
    } else if (mermaidTheme === 'ocean') {
      effectiveTheme = 'base';
      themeVariables = { ...themeVariables, ...oceanTheme };
    } else if (mermaidTheme === 'cinder') {
      effectiveTheme = 'dark';
      themeVariables = { ...themeVariables, ...cinderTheme };
    } else if (mermaidTheme === 'mint') {
      effectiveTheme = 'base';
      themeVariables = { ...themeVariables, ...mintTheme };
    }


    mermaidInstance.initialize({
      startOnLoad: false,
      securityLevel: 'loose',
      theme: effectiveTheme,
      fontFamily: fontFamily,
      flowchart: {
        useMaxWidth: false,
      },
      themeVariables: themeVariables,
      padding: 10,
    });
    
    const id = `mermaid-graph-${Math.random().toString(36).substring(2, 9)}`;

    const renderMermaid = async () => {
      try {
        // First, validate the Mermaid code
        await mermaidInstance.parse(code);
        
        // If valid, render it
        const { svg } = await mermaidInstance.render(id, code);

        if (containerRef.current) {
          containerRef.current.innerHTML = svg;
          const svgElement = containerRef.current.querySelector('svg');
          if (svgElement) {
            svgElement.style.maxWidth = '100%';
            svgElement.style.height = 'auto';
            svgElement.removeAttribute('height');

            // Special handling for handwritten fonts to prevent clipping
            const isHandwritten = fontFamily.includes('Caveat') || fontFamily.includes('Gaegu');
            if (isHandwritten) {
              svgElement.style.transform = 'scale(0.95)';
              svgElement.style.width = '105.26%'; // 1 / 0.95
              svgElement.style.height = '105.26%';
            } else {
              svgElement.style.transform = '';
              svgElement.style.width = '';
              svgElement.style.height = '';
            }
          }
        }
        setError(null);
        onValidate(true);
      } catch (e: any) {
        if (containerRef.current) {
            containerRef.current.innerHTML = '';
        }
        setError(e.str || e.message || "Invalid Mermaid syntax.");
        onValidate(false);
      }
    };
    
    if (code.trim()) {
        renderMermaid();
    } else {
        if (containerRef.current) {
            containerRef.current.innerHTML = '';
        }
        setError(null);
        onValidate(true);
    }

  }, [code, mermaidTheme, fontFamily, fontSize, mermaidInstance, onValidate]);

  const aspectRatioStyle = aspectRatio !== 'auto' ? { aspectRatio: aspectRatio.replace(':', ' / ') } : {};
  
  const transparentBgStyle = {
    '--checkerboard-color-1': 'hsl(var(--card))',
    '--checkerboard-color-2': 'hsl(var(--background))',
    backgroundImage: `
      linear-gradient(45deg, var(--checkerboard-color-1) 25%, transparent 25%),
      linear-gradient(-45deg, var(--checkerboard-color-1) 25%, transparent 25%),
      linear-gradient(45deg, transparent 75%, var(--checkerboard-color-1) 75%),
      linear-gradient(-45deg, transparent 75%, var(--checkerboard-color-1) 75%)
    `,
    backgroundSize: '24px 24px',
    backgroundPosition: '0 0, 0 12px, 12px -12px, -12px 0px',
    backgroundColor: 'var(--checkerboard-color-2)',
  };

  return (
    <div 
      className={cn(
        "w-full h-full p-4 flex items-start justify-center overflow-auto"
      )}
      style={transparentBgStyle as React.CSSProperties}
    >
        {error && (
            <div className="text-destructive text-center p-4 rounded-md border border-destructive/50 bg-destructive/10">
                <p className="font-bold">Syntax Error</p>
                <p className="font-mono text-sm mt-2">{error}</p>
            </div>
        )}
        <div 
          ref={containerRef} 
          className="flex items-center justify-center transition-transform duration-300"
          style={{ 
            transform: `scale(${zoom})`, 
            transformOrigin: 'top center',
            width: aspectRatio !== 'auto' ? '100%' : undefined,
            height: aspectRatio !== 'auto' ? '100%' : undefined,
            ...aspectRatioStyle 
          }}
        />
    </div>
  );
}
