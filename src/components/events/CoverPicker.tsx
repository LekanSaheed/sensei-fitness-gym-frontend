"use client";

import ImageUploader from "@/components/content/ImageUploader";
import DialogModal from "@/components/dialog-modal";
import SectionLoader from "@/components/SectionLoader";
import { useGetGalleryQuery } from "@/redux/api-slices/content.slice";
import { cldImage } from "@/utils/images";
import { Gallery } from "iconsax-react";
import React, { useState } from "react";

/** Choose one photo from the gallery, or upload a new one */
const CoverPicker = ({
  open,
  setOpen,
  onPick,
}: {
  open: boolean;
  setOpen: (open: boolean) => void;
  onPick: (image: { _id: string; url: string }) => void;
}) => {
  const [page, setPage] = useState(1);

  const { data, isLoading, isError, refetch } = useGetGalleryQuery(
    { page, limit: 24 },
    { skip: !open }
  );

  const images = data?.data?.data || [];

  const info = data?.data?.paginationInfo;

  const pick = (image: { _id: string; url: string }) => {
    onPick(image);
    setOpen(false);
  };

  return (
    <DialogModal
      open={open}
      setOpen={setOpen}
      title="Choose a cover photo"
      description="Upload a new photo, or tap one from the gallery."
      icon={Gallery}
      size="lg"
    >
      <ImageUploader
        compact
        onUploaded={(_count, uploaded) => uploaded[0] && pick(uploaded[0])}
      />

      <div className="mt-5">
        <SectionLoader loading={isLoading} error={isError} refetch={refetch} />

        <ul className="grid grid-cols-3 sm:grid-cols-4 gap-2">
          {images.map((image) => (
            <li key={image._id}>
              <button
                type="button"
                aria-label={image.caption || "Use this photo"}
                onClick={() => pick(image)}
                className="block w-full aspect-[4/3] rounded-[12px] overflow-hidden bg-gray-100 hover:ring-4 hover:ring-default/30 focus-visible:ring-4 focus-visible:ring-default/40 outline-none"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={cldImage(image.url, { width: 320, height: 240 })}
                  alt=""
                  loading="lazy"
                  className="h-full w-full object-cover"
                />
              </button>
            </li>
          ))}
        </ul>

        {info && info.totalPages > 1 && (
          <div className="flex justify-center items-center gap-4 mt-4 text-[13px] font-semibold">
            <button
              type="button"
              disabled={page <= 1}
              onClick={() => setPage(page - 1)}
              className="disabled:text-gray-300"
            >
              Previous
            </button>
            <span className="text-gray-500">
              {page} of {info.totalPages}
            </span>
            <button
              type="button"
              disabled={!info.hasNext}
              onClick={() => setPage(page + 1)}
              className="disabled:text-gray-300"
            >
              Next
            </button>
          </div>
        )}
      </div>
    </DialogModal>
  );
};

export default CoverPicker;
