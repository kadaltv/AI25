import React, { useState, useCallback, useRef, useEffect } from 'react';
import { generateImage, editImage } from '../services/geminiService';
import { Spinner } from './Spinner';
import { Wand2, Download, AspectRatio16to9, AspectRatio4to3, AspectRatio1to1, AspectRatio3to4, AspectRatio9to16, UploadCloud, X } from './Icons';

type AspectRatio = '16:9' | '4:3' | '1:1' | '3:4' | '9:16';

interface ImageHistoryItem {
    imageUrl: string;
    prompt: string;
}

const aspectRatioIcons: Record<AspectRatio, React.ReactNode> = {
    '16:9': <AspectRatio16to9 className="w-5 h-5" />,
    '4:3': <AspectRatio4to3 className="w-5 h-5" />,
    '1:1': <AspectRatio1to1 className="w-5 h-5" />,
    '3:4': <AspectRatio3to4 className="w-5 h-5" />,
    '9:16': <AspectRatio9to16 className="w-5 h-5" />,
};

const MAX_UPLOAD_IMAGES = 5;

export const ImageGenerator: React.FC = () => {
    const [prompt, setPrompt] = useState<string>('A majestic synthwave lion, king of the cyber jungle, neon mane, 8k, ultra-detailed.');
    const [imageUrl, setImageUrl] = useState<string | null>(null);
    const [uploadedImages, setUploadedImages] = useState<string[]>([]);
    const [isLoading, setIsLoading] = useState<boolean>(false);
    const [error, setError] = useState<string | null>(null);
    const [isDragging, setIsDragging] = useState<boolean>(false);
    const [aspectRatio, setAspectRatio] = useState<AspectRatio>('16:9');
    const [history, setHistory] = useState<ImageHistoryItem[]>([]);
    const fileInputRef = useRef<HTMLInputElement>(null);
    const textareaRef = useRef<HTMLTextAreaElement>(null);

    useEffect(() => {
        const textarea = textareaRef.current;
        if (textarea) {
            textarea.style.height = 'auto'; // Reset height to shrink if text is deleted
            textarea.style.height = `${textarea.scrollHeight}px`; // Set height to scroll height
        }
    }, [prompt]);

    const handleGenerate = useCallback(async () => {
        if (!prompt.trim()) {
            setError("Prompt cannot be empty.");
            return;
        }
        setIsLoading(true);
        setError(null);

        try {
            const url = uploadedImages.length > 0 
                ? await editImage(prompt, uploadedImages) 
                : await generateImage(prompt, aspectRatio);
            setImageUrl(url);
            setHistory(prev => [{ imageUrl: url, prompt }, ...prev]);
        } catch (e) {
            const errorMessage = e instanceof Error ? e.message : "An unknown error occurred.";
            setError(errorMessage);
        } finally {
            setIsLoading(false);
        }
    }, [prompt, aspectRatio, uploadedImages]);

    const handleDownload = useCallback(() => {
        if (!imageUrl) return;
        const link = document.createElement('a');
        link.href = imageUrl;
        const filename = prompt.substring(0, 50).replace(/[\s\W]+/g, '_').toLowerCase() + '.jpeg';
        link.download = filename || 'generated-image.jpeg';
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    }, [imageUrl, prompt]);
    
    const handleFileSelect = (files: FileList | null) => {
        if (!files) return;

        const fileArray = Array.from(files);

        if (uploadedImages.length + fileArray.length > MAX_UPLOAD_IMAGES) {
            setError(`You can only upload a maximum of ${MAX_UPLOAD_IMAGES} images.`);
            return;
        }
        
        setError(null); // Clear previous errors

        let validFilesCount = 0;
        fileArray.forEach(file => {
             if (file && file.type.startsWith('image/')) {
                validFilesCount++;
                const reader = new FileReader();
                reader.onloadend = () => {
                    setUploadedImages(prev => [...prev, reader.result as string]);
                };
                reader.readAsDataURL(file);
            }
        });
        
        if (validFilesCount > 0) {
            setImageUrl(null);
            setHistory([]);
            if(uploadedImages.length === 0) {
                setPrompt("Combine these images into a single, cohesive scene with a consistent art style.");
            }
        }
    };

    const onFileInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        handleFileSelect(e.target.files);
        e.target.value = ''; // Reset for re-uploading the same file
    };

    const handleDragOver = (e: React.DragEvent<HTMLDivElement>) => {
        e.preventDefault();
        e.stopPropagation();
        setIsDragging(true);
    };

    const handleDragLeave = (e: React.DragEvent<HTMLDivElement>) => {
        e.preventDefault();
        e.stopPropagation();
        setIsDragging(false);
    };

    const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
        e.preventDefault();
        e.stopPropagation();
        setIsDragging(false);
        handleFileSelect(e.dataTransfer.files);
    };

    const handleStartOver = () => {
        setUploadedImages([]);
        setImageUrl(null);
        setPrompt("A majestic synthwave lion, king of the cyber jungle, neon mane, 8k, ultra-detailed.");
        setError(null);
        setHistory([]);
    };

    const handleRemoveImage = (indexToRemove: number) => {
        setUploadedImages(prev => prev.filter((_, index) => index !== indexToRemove));
    };
    
    const handleSelectFromHistory = useCallback((item: ImageHistoryItem) => {
        setImageUrl(item.imageUrl);
        setPrompt(item.prompt);
    }, []);

    return (
        <div className="flex flex-col items-center justify-start h-full text-center">
            <div className="w-full max-w-5xl">
                <h2 className="text-3xl font-bold text-white mb-2">Image Generator</h2>
                <p className="text-gray-400 mb-6">
                    {uploadedImages.length > 0 ? "Describe the edits you want to make to your images." : "Describe anything you can imagine, and let AI bring it to life."}
                </p>
                
                <div className="w-full max-w-3xl mx-auto">
                    <div className="flex flex-col gap-4 mb-4">
                        <textarea
                            ref={textareaRef}
                            value={prompt}
                            onChange={(e) => setPrompt(e.target.value)}
                            placeholder={uploadedImages.length > 0 ? "e.g., Combine these into a fantasy landscape painting" : "e.g., A cinematic shot of a raccoon astronaut on Mars"}
                            className="w-full p-4 bg-gray-800 border border-gray-700 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-purple-500 transition-colors resize-none max-h-64 overflow-y-auto"
                            rows={3}
                        />
                        <div className="flex flex-col sm:flex-row items-center sm:items-end gap-4">
                             {uploadedImages.length === 0 && (
                                <div className="w-full sm:w-auto">
                                    <label className="block text-sm text-left font-medium text-gray-400 mb-1 ml-1">Aspect Ratio</label>
                                    <div className="flex justify-center items-center gap-2 bg-gray-800 border border-gray-700 rounded-lg p-1">
                                        {(['16:9', '4:3', '1:1', '3:4', '9:16'] as AspectRatio[]).map((ratio) => (
                                            <button
                                                key={ratio}
                                                onClick={() => setAspectRatio(ratio)}
                                                className={`flex items-center gap-2 px-3 py-2 text-sm font-semibold rounded-md transition-colors ${
                                                    aspectRatio === ratio
                                                        ? 'bg-purple-600 text-white'
                                                        : 'text-gray-300 hover:bg-gray-700'
                                                }`}
                                                title={`Set aspect ratio to ${ratio}`}
                                                aria-label={`Set aspect ratio to ${ratio}`}
                                            >
                                                {aspectRatioIcons[ratio]}
                                                <span>{ratio}</span>
                                            </button>
                                        ))}
                                    </div>
                                </div>
                            )}
                            <button
                                onClick={handleGenerate}
                                disabled={isLoading || !prompt}
                                className="flex-grow w-full sm:w-auto flex items-center justify-center gap-2 px-6 py-3 bg-purple-600 text-white font-semibold rounded-lg disabled:bg-purple-800 disabled:cursor-not-allowed hover:bg-purple-500 transition-colors"
                            >
                                {isLoading ? <Spinner /> : <Wand2 className="w-5 h-5" />}
                                Generate
                            </button>
                        </div>
                    </div>
                </div>


                {error && <div className="bg-red-900/50 border border-red-700 text-red-300 p-4 rounded-lg mb-6 max-w-3xl mx-auto whitespace-pre-line">{error}</div>}
                
                <div 
                    className={`w-full max-w-5xl mx-auto bg-gray-900 border border-gray-700 rounded-lg flex items-center justify-center overflow-hidden relative transition-all duration-300 ease-in-out min-h-[300px]`}
                    onDragOver={handleDragOver}
                    onDragLeave={handleDragLeave}
                    onDrop={handleDrop}
                >
                    {isLoading && (
                        <div className="absolute inset-0 flex items-center justify-center bg-gray-900/80 z-20">
                           <Spinner size="lg" />
                        </div>
                    )}
                    {imageUrl && !isLoading && (
                         <>
                            <img src={imageUrl} alt={prompt} className="w-full h-full object-contain max-h-[75vh]" />
                            <div className="absolute top-3 right-3 flex items-center gap-2">
                                <button
                                    onClick={handleDownload}
                                    className="p-2 bg-black/50 text-white rounded-full hover:bg-black/75 transition-colors"
                                    aria-label="Download image"
                                    title="Download image"
                                >
                                    <Download className="w-6 h-6" />
                                </button>
                                <button
                                    onClick={handleStartOver}
                                    className="p-2 bg-black/50 text-white rounded-full hover:bg-black/75 transition-colors"
                                    aria-label="Start over"
                                    title="Start over"
                                >
                                    <X className="w-6 h-6" />
                                </button>
                            </div>
                        </>
                    )}
                    {!imageUrl && !isLoading && uploadedImages.length > 0 && (
                        <div className="w-full p-4">
                            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
                                {uploadedImages.map((img, index) => (
                                    <div key={index} className="relative group aspect-square">
                                        <img src={img} alt={`uploaded preview ${index + 1}`} className="w-full h-full object-cover rounded-lg" />
                                        <button
                                            onClick={() => handleRemoveImage(index)}
                                            className="absolute top-1 right-1 p-1 bg-black/60 text-white rounded-full hover:bg-black/80 opacity-0 group-hover:opacity-100 transition-opacity"
                                            aria-label="Remove image"
                                            title="Remove image"
                                        >
                                            <X className="w-4 h-4" />
                                        </button>
                                    </div>
                                ))}
                                {uploadedImages.length < MAX_UPLOAD_IMAGES && (
                                    <button
                                        onClick={() => fileInputRef.current?.click()}
                                        className={`flex flex-col items-center justify-center aspect-square border-2 border-dashed rounded-lg cursor-pointer transition-colors ${isDragging ? 'border-purple-500 bg-purple-900/20' : 'border-gray-600 hover:border-gray-500 hover:bg-gray-800'}`}
                                    >
                                        <UploadCloud className="w-8 h-8 text-gray-500 mb-2" />
                                        <span className="text-gray-400 text-sm font-semibold">Add more</span>
                                    </button>
                                )}
                            </div>
                             <p className="text-center text-sm text-gray-500 mt-4">{uploadedImages.length} / {MAX_UPLOAD_IMAGES} images</p>
                        </div>
                    )}
                    {!imageUrl && !isLoading && uploadedImages.length === 0 && (
                        <div
                            className={`w-full h-full flex flex-col items-center justify-center p-8 cursor-pointer transition-colors min-h-[300px] ${isDragging ? 'border-purple-500 bg-purple-900/20' : 'border-transparent'}`}
                            onClick={() => fileInputRef.current?.click()}
                        >
                            <UploadCloud className="w-12 h-12 text-gray-500 mb-4" />
                            <p className="text-gray-400 font-semibold">Drag & drop image(s) here</p>
                            <p className="text-gray-500 text-sm">or click to upload (up to {MAX_UPLOAD_IMAGES})</p>
                        </div>
                    )}
                    <input
                        type="file"
                        ref={fileInputRef}
                        onChange={onFileInputChange}
                        className="hidden"
                        accept="image/png, image/jpeg, image/webp"
                        multiple
                    />
                </div>
                
                {history.length > 0 && (
                    <div className="w-full mt-8">
                        <h3 className="text-xl font-bold text-white text-left mb-4">History</h3>
                        <div className="flex gap-4 overflow-x-auto pb-4 -mx-4 px-4">
                            {history.map((item, index) => (
                                <button
                                    key={`${index}-${item.imageUrl.slice(-10)}`}
                                    onClick={() => handleSelectFromHistory(item)}
                                    className="relative flex-shrink-0 w-32 h-32 md:w-40 md:h-40 rounded-lg overflow-hidden group focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-gray-900 focus:ring-purple-500 transition-all duration-200 hover:scale-105"
                                    title={item.prompt}
                                >
                                    <img src={item.imageUrl} alt={item.prompt} className="w-full h-full object-cover" />
                                    <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity duration-200"></div>
                                </button>
                            ))}
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
};