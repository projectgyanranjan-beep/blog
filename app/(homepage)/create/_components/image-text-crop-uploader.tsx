"use client";

import { useState, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Upload, X, ImageIcon, Check } from "lucide-react";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

interface ImageTextCropUploaderProps {
  onImageUpload?: (imageKey: string, imageUrl: string) => void;
  className?: string;
}

export function ImageTextCropUploader({ 
  onImageUpload,
  className 
}: ImageTextCropUploaderProps) {
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [imageDimensions, setImageDimensions] = useState<{ width: number; height: number } | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setImageFile(file);
      const reader = new FileReader();
      reader.onloadend = () => {
        const img = new window.Image();
        img.onload = () => {
          setImageDimensions({ width: img.width, height: img.height });
        };
        img.src = reader.result as string;
        setImagePreview(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleRemoveImage = () => {
    setImagePreview(null);
    setImageFile(null);
    setImageDimensions(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const handleUpload = async () => {
    if (!imageFile) {
      toast.error("Please select an image first");
      return;
    }

    try {
      setUploading(true);
      console.log(`=== IMAGE-TEXT UPLOADER: Starting upload ===`);
      toast.loading(`Uploading to Image-Text (blog-content folder)...`, { id: "image-upload" });

      // Create FormData for upload with original file
      const formData = new FormData();
      formData.append("file", imageFile);
      formData.append("type", "blog-content");

      console.log(`ImageTextUploader: Uploading with type: blog-content`);

      // Upload to your backend/S3
      const response = await fetch("/api/upload", {
        method: "POST",
        body: formData,
      });

      if (!response.ok) {
        const errorData = await response.json();
        console.error("Upload failed:", errorData);
        throw new Error(errorData.error || "Upload failed");
      }

      const data = await response.json();
      console.log(`ImageTextUploader: Upload response:`, data);
      
      // Call the callback with uploaded image key and URL
      onImageUpload?.(data.key, data.url);

      // Reset state
      handleRemoveImage();
      
      toast.success(`Image uploaded to Image-Text! (${data.key})`, { id: "image-upload" });
    } catch (error) {
      console.error("Upload error:", error);
      toast.error("Failed to upload image. Please try again.", { id: "image-upload" });
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className={cn("border border-border rounded-lg overflow-hidden", className)}>
      <div className="p-4">
        {!imagePreview ? (
          <div className="flex flex-col items-center justify-center min-h-[200px] border-2 border-dashed border-border rounded-lg">
            <ImageIcon className="h-12 w-12 text-muted-foreground mb-2" />
            <p className="text-sm text-muted-foreground mb-4">Upload an image</p>
            <label htmlFor="image-uploader-upload" className="cursor-pointer">
              <Button type="button" size="sm" variant="outline" className="gap-2" asChild>
                <span>
                  <Upload className="h-4 w-4" />
                  Select Image
                </span>
              </Button>
              <input
                ref={fileInputRef}
                id="image-uploader-upload"
                type="file"
                accept="image/*"
                onChange={handleImageChange}
                className="hidden"
              />
            </label>
          </div>
        ) : (
          <div className="space-y-4">
            {/* Image Preview */}
            <div className="relative border border-border rounded-lg overflow-hidden">
              <img
                src={imagePreview}
                alt="Preview"
                className="w-full h-auto"
              />
              {imageDimensions && (
                <div className="absolute bottom-2 left-2 bg-black/70 text-white text-xs px-2 py-1 rounded">
                  {imageDimensions.width} × {imageDimensions.height} px
                </div>
              )}
            </div>

            {/* Action Buttons */}
            <div className="flex justify-end gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={handleRemoveImage}
                disabled={uploading}
              >
                <X className="h-4 w-4 mr-2" />
                Cancel
              </Button>
              <Button
                type="button"
                onClick={handleUpload}
                disabled={uploading}
              >
                <Check className="h-4 w-4 mr-2" />
                {uploading ? "Uploading..." : "Upload"}
              </Button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
