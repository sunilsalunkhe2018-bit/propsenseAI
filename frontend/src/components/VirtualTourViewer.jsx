import React, { useState, useRef, useEffect } from 'react';
import { X, ZoomIn, ZoomOut, Maximize2, Move, RotateCw } from 'lucide-react';
import { Button } from '../components/ui/button';

const VirtualTourViewer = ({ panoramas, onClose }) => {
  const [currentPanorama, setCurrentPanorama] = useState(0);
  const [rotation, setRotation] = useState(0);
  const [zoom, setZoom] = useState(1);
  const [isDragging, setIsDragging] = useState(false);
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 });
  const imageRef = useRef(null);

  const panorama = panoramas[currentPanorama];

  const handleMouseDown = (e) => {
    setIsDragging(true);
    setDragStart({ x: e.clientX, y: e.clientY });
  };

  const handleMouseMove = (e) => {
    if (isDragging) {
      const deltaX = e.clientX - dragStart.x;
      setRotation(prev => prev + deltaX * 0.5);
      setDragStart({ x: e.clientX, y: e.clientY });
    }
  };

  const handleMouseUp = () => {
    setIsDragging(false);
  };

  useEffect(() => {
    if (isDragging) {
      document.addEventListener('mousemove', handleMouseMove);
      document.addEventListener('mouseup', handleMouseUp);
      return () => {
        document.removeEventListener('mousemove', handleMouseMove);
        document.removeEventListener('mouseup', handleMouseUp);
      };
    }
  }, [isDragging]);

  const handleZoomIn = () => setZoom(prev => Math.min(prev + 0.2, 3));
  const handleZoomOut = () => setZoom(prev => Math.max(prev - 0.2, 0.5));
  const handleReset = () => {
    setRotation(0);
    setZoom(1);
  };

  return (
    <div className="fixed inset-0 z-50 bg-black flex items-center justify-center">
      {/* Header */}
      <div className="absolute top-0 left-0 right-0 bg-gradient-to-b from-black/80 to-transparent p-4 z-10">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <div className="text-white">
            <h2 className="text-xl font-bold">{panorama.title}</h2>
            <p className="text-sm text-gray-300">
              Scene {currentPanorama + 1} of {panoramas.length}
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-2 text-white hover:bg-white/20 rounded-full transition-colors"
          >
            <X className="w-6 h-6" />
          </button>
        </div>
      </div>

      {/* 360° Viewer */}
      <div
        className="relative w-full h-full overflow-hidden cursor-move"
        onMouseDown={handleMouseDown}
      >
        <div
          ref={imageRef}
          className="absolute inset-0 flex items-center justify-center transition-transform duration-100"
          style={{
            transform: `scale(${zoom}) rotate(${rotation * 0.1}deg)`
          }}
        >
          <img
            src={panorama.imageUrl}
            alt={panorama.title}
            className="w-full h-full object-cover"
            draggable={false}
            style={{
              transform: `translateX(${rotation}px)`
            }}
          />
        </div>

        {/* Hotspots */}
        {panorama.hotspots?.map((hotspot, idx) => (
          <button
            key={idx}
            className="absolute w-8 h-8 bg-indigo-500 rounded-full flex items-center justify-center text-white hover:bg-indigo-600 transition-colors animate-pulse"
            style={{
              left: `${hotspot.x}%`,
              top: `${hotspot.y}%`,
              transform: 'translate(-50%, -50%)'
            }}
            onClick={() => hotspot.onClick?.()}
          >
            {hotspot.icon || '+'}
          </button>
        ))}
      </div>

      {/* Controls */}
      <div className="absolute bottom-8 left-1/2 -translate-x-1/2 flex items-center gap-2 bg-black/80 backdrop-blur-sm rounded-full p-2">
        <Button
          variant="ghost"
          size="sm"
          onClick={handleZoomOut}
          className="text-white hover:bg-white/20"
        >
          <ZoomOut className="w-5 h-5" />
        </Button>
        <Button
          variant="ghost"
          size="sm"
          onClick={handleZoomIn}
          className="text-white hover:bg-white/20"
        >
          <ZoomIn className="w-5 h-5" />
        </Button>
        <Button
          variant="ghost"
          size="sm"
          onClick={handleReset}
          className="text-white hover:bg-white/20"
        >
          <RotateCw className="w-5 h-5" />
        </Button>
        <div className="w-px h-6 bg-gray-600 mx-2" />
        <div className="flex items-center gap-1 text-white text-sm px-2">
          <Move className="w-4 h-4" />
          <span>Drag to rotate</span>
        </div>
      </div>

      {/* Scene Navigation */}
      {panoramas.length > 1 && (
        <div className="absolute bottom-8 right-8 flex flex-col gap-2">
          {panoramas.map((pano, idx) => (
            <button
              key={idx}
              onClick={() => setCurrentPanorama(idx)}
              className={`w-16 h-16 rounded-lg overflow-hidden border-2 transition-all ${
                idx === currentPanorama
                  ? 'border-indigo-500 scale-110'
                  : 'border-white/30 hover:border-white/60'
              }`}
            >
              <img
                src={pano.imageUrl}
                alt={pano.title}
                className="w-full h-full object-cover"
              />
            </button>
          ))}
        </div>
      )}

      {/* Info Badge */}
      <div className="absolute top-20 right-8 bg-indigo-500 text-white px-4 py-2 rounded-lg shadow-lg">
        <div className="flex items-center gap-2">
          <Maximize2 className="w-4 h-4" />
          <span className="text-sm font-medium">360° Virtual Tour</span>
        </div>
      </div>
    </div>
  );
};

export default VirtualTourViewer;
