import React, { useRef, useState, useEffect } from 'react';
import { X, PenTool, RotateCcw, Check, Loader2, Type } from 'lucide-react';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Tabs, TabsContent, TabsList, TabsTrigger } from './ui/tabs';

const SignatureCanvas = ({ isOpen, onClose, onSave, signerType, loading }) => {
  const canvasRef = useRef(null);
  const [isDrawing, setIsDrawing] = useState(false);
  const [hasSignature, setHasSignature] = useState(false);
  const [signatureMode, setSignatureMode] = useState('draw');
  const [typedName, setTypedName] = useState('');

  useEffect(() => {
    if (isOpen && canvasRef.current) {
      const canvas = canvasRef.current;
      const ctx = canvas.getContext('2d');
      
      // Set canvas size
      canvas.width = canvas.offsetWidth;
      canvas.height = canvas.offsetHeight;
      
      // Set drawing style
      ctx.strokeStyle = '#1e40af';
      ctx.lineWidth = 2;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
    }
  }, [isOpen, signatureMode]);

  const getCoordinates = (e) => {
    const canvas = canvasRef.current;
    const rect = canvas.getBoundingClientRect();
    
    if (e.touches) {
      return {
        x: e.touches[0].clientX - rect.left,
        y: e.touches[0].clientY - rect.top
      };
    }
    
    return {
      x: e.clientX - rect.left,
      y: e.clientY - rect.top
    };
  };

  const startDrawing = (e) => {
    e.preventDefault();
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    const { x, y } = getCoordinates(e);
    
    ctx.beginPath();
    ctx.moveTo(x, y);
    setIsDrawing(true);
  };

  const draw = (e) => {
    if (!isDrawing) return;
    e.preventDefault();
    
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    const { x, y } = getCoordinates(e);
    
    ctx.lineTo(x, y);
    ctx.stroke();
    setHasSignature(true);
  };

  const stopDrawing = () => {
    setIsDrawing(false);
  };

  const clearCanvas = () => {
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    setHasSignature(false);
  };

  const generateTypedSignature = () => {
    if (!typedName.trim()) return null;
    
    const canvas = document.createElement('canvas');
    canvas.width = 400;
    canvas.height = 100;
    const ctx = canvas.getContext('2d');
    
    // Clear canvas
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    
    // Draw signature
    ctx.fillStyle = '#1e40af';
    ctx.font = 'italic 36px "Brush Script MT", cursive, Georgia';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(typedName, canvas.width / 2, canvas.height / 2);
    
    return canvas.toDataURL('image/png');
  };

  const handleSave = () => {
    let signatureData;
    
    if (signatureMode === 'draw') {
      if (!hasSignature) return;
      signatureData = canvasRef.current.toDataURL('image/png');
    } else {
      signatureData = generateTypedSignature();
      if (!signatureData) return;
    }
    
    onSave(signatureData);
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b bg-gradient-to-r from-blue-500 to-indigo-500 text-white">
          <div className="flex items-center gap-2">
            <PenTool className="w-5 h-5" />
            <h3 className="font-bold">
              {signerType === 'landlord' ? 'Landlord' : 'Tenant'} Signature
            </h3>
          </div>
          <button onClick={onClose} className="p-1 hover:bg-white/20 rounded-full">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6">
          <Tabs value={signatureMode} onValueChange={setSignatureMode}>
            <TabsList className="grid w-full grid-cols-2 mb-4">
              <TabsTrigger value="draw" className="flex items-center gap-2">
                <PenTool className="w-4 h-4" />
                Draw
              </TabsTrigger>
              <TabsTrigger value="type" className="flex items-center gap-2">
                <Type className="w-4 h-4" />
                Type
              </TabsTrigger>
            </TabsList>

            <TabsContent value="draw">
              <p className="text-sm text-gray-500 mb-3">Draw your signature below:</p>
              <div className="border-2 border-dashed border-gray-300 rounded-lg bg-gray-50 relative">
                <canvas
                  ref={canvasRef}
                  className="w-full h-40 cursor-crosshair touch-none"
                  onMouseDown={startDrawing}
                  onMouseMove={draw}
                  onMouseUp={stopDrawing}
                  onMouseLeave={stopDrawing}
                  onTouchStart={startDrawing}
                  onTouchMove={draw}
                  onTouchEnd={stopDrawing}
                />
                {!hasSignature && (
                  <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                    <p className="text-gray-400">Sign here</p>
                  </div>
                )}
              </div>
              <Button
                variant="outline"
                size="sm"
                onClick={clearCanvas}
                className="mt-2"
              >
                <RotateCcw className="w-4 h-4 mr-2" />
                Clear
              </Button>
            </TabsContent>

            <TabsContent value="type">
              <p className="text-sm text-gray-500 mb-3">Type your full name:</p>
              <Input
                value={typedName}
                onChange={(e) => setTypedName(e.target.value)}
                placeholder="Enter your full name"
                className="mb-4"
              />
              {typedName && (
                <div className="border rounded-lg bg-gray-50 p-4">
                  <p className="text-sm text-gray-500 mb-2">Preview:</p>
                  <p
                    className="text-3xl text-blue-800 text-center"
                    style={{ fontFamily: '"Brush Script MT", cursive, Georgia', fontStyle: 'italic' }}
                  >
                    {typedName}
                  </p>
                </div>
              )}
            </TabsContent>
          </Tabs>

          <div className="mt-4 p-3 bg-yellow-50 border border-yellow-200 rounded-lg text-sm text-yellow-700">
            By signing, you agree that this electronic signature is legally binding and equivalent to a handwritten signature.
          </div>
        </div>

        {/* Footer */}
        <div className="p-4 border-t bg-gray-50 flex items-center justify-end gap-3">
          <Button variant="outline" onClick={onClose}>Cancel</Button>
          <Button
            onClick={handleSave}
            disabled={loading || (signatureMode === 'draw' ? !hasSignature : !typedName.trim())}
            className="bg-blue-600 hover:bg-blue-700 text-white"
          >
            {loading ? (
              <><Loader2 className="w-4 h-4 mr-2 animate-spin" /> Saving...</>
            ) : (
              <><Check className="w-4 h-4 mr-2" /> Apply Signature</>
            )}
          </Button>
        </div>
      </div>
    </div>
  );
};

export default SignatureCanvas;
