import { GoogleMap, MarkerF, useJsApiLoader } from "@react-google-maps/api";
import { useEffect, useState } from "react";
import { ChatWindow } from "../components/chat/ChatWindow";
import type { Product } from "../types/product";
import { api } from "../services/api";
import { mockProducts } from "../data/mockProducts";
import { normalizeProduct } from "../utils/product";

const formatStatus = (status: Product["status"]) => {
  const labels: Record<Product["status"], string> = {
    DISPONIVEL: "Disponível",
    RESERVADO: "Reservado",
    VENDIDO: "Vendido",
  };

  return labels[status] ?? status;
};

const mapsApiKey = import.meta.env.VITE_GOOGLE_MAPS_API_KEY as
  | string
  | undefined;

interface ProductDetailPageProps {
  productId: string;
  currentUserId?: string;
  onEdit?: (product: Product) => void;
  onDelete?: (productId: string) => void;
  onViewSeller?: (sellerId: string) => void;
}

export function ProductDetailPage({
  productId,
  currentUserId,
  onEdit,
  onDelete,
  onViewSeller,
}: ProductDetailPageProps) {
  const [product, setProduct] = useState<Product | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedImage, setSelectedImage] = useState<string | null>(null);
  const [isOwnerMenuOpen, setIsOwnerMenuOpen] = useState(false);
  const { isLoaded: isMapsLoaded } = useJsApiLoader({
    id: "brickeando-google-maps",
    googleMapsApiKey: mapsApiKey ?? "",
  });

  useEffect(() => {
    const loadProduct = async () => {
      try {
        setIsLoading(true);
        const response = await api.getProductById(productId);

        const normalizedProduct = normalizeProduct(response);
        setProduct(normalizedProduct);
        setSelectedImage(normalizedProduct.imageUrl ?? null);
      } catch {
        const foundDemoProduct =
          mockProducts.find((item) => item.id === productId) ?? mockProducts[0];
        setProduct(foundDemoProduct ?? null);
        setSelectedImage(foundDemoProduct?.imageUrl ?? null);
      } finally {
        setIsLoading(false);
      }
    };

    loadProduct();
  }, [productId]);

  if (isLoading) {
    return <p>Carregando detalhe do produto...</p>;
  }

  if (!product) {
    return <p>Produto não encontrado.</p>;
  }

  const isOwner = Boolean(currentUserId && product.seller.id === currentUserId);
  const productImages = product.images?.length
    ? product.images
    : product.imageUrl
      ? [product.imageUrl]
      : [];
  const mainImage = selectedImage ?? productImages[0];
  const locationCoordinates =
    typeof product.latitude === "number" &&
    typeof product.longitude === "number"
      ? { lat: product.latitude, lng: product.longitude }
      : null;

  const markAsSold = async () => {
    if (!product) return;
    try {
      const updated = await api.updateProduct(product.id, { status: "VENDIDO" });
      setProduct(normalizeProduct(updated));
      setIsOwnerMenuOpen(false);
    } catch {
      // O feedback visual usa o estado atual quando a API não confirma a alteração.
    }
  };

  return (
    <div>
      <div className="detail-layout">
        <div className="detail-gallery">
          {product.status === "VENDIDO" ? <div className="sold-overlay">VENDIDO</div> : null}
          <img
            src={mainImage ?? "https://placehold.co/600x400?text=Produto"}
            alt={product.title}
            className="detail-image"
          />
          {productImages.length > 1 ? (
            <div
              className="detail-thumbnails"
              aria-label="Outras fotos do anúncio"
            >
              {productImages.map((image, index) => (
                <button
                  type="button"
                  key={`${image}-${index}`}
                  className={
                    image === mainImage
                      ? "detail-thumbnail is-selected"
                      : "detail-thumbnail"
                  }
                  onClick={() => setSelectedImage(image)}
                  aria-label={`Ver foto ${index + 1}`}
                >
                  <img
                    src={image}
                    alt={`${product.title} - foto ${index + 1}`}
                  />
                </button>
              ))}
            </div>
          ) : null}
        </div>

        <aside className="detail-meta">
          <span className="detail-status">{formatStatus(product.status)}</span>
          <h1 className="detail-title">{product.title}</h1>
          <p className="detail-price">R$ {Number(product.price).toFixed(2)}</p>
          <p className="detail-description">{product.description}</p>
          <p>
            <strong>Vendedor:</strong>{" "}
            <button
              type="button"
              className="seller-profile-link"
              onClick={() => onViewSeller?.(product.seller.id)}
            >
              {product.seller.name}
            </button>
          </p>
          <div className="detail-location">
            <div className="detail-location-heading">
              <div>
                <strong>Localização</strong>
                <span>{product.locationName ?? "Não informada"}</span>
              </div>
              {locationCoordinates ? (
                <a
                  href={`https://www.google.com/maps/search/?api=1&query=${locationCoordinates.lat},${locationCoordinates.lng}`}
                  target="_blank"
                  rel="noreferrer"
                >
                  Abrir no mapa
                </a>
              ) : null}
            </div>
            {isMapsLoaded && mapsApiKey && locationCoordinates ? (
              <GoogleMap
                mapContainerClassName="detail-location-map"
                center={locationCoordinates}
                zoom={13}
                options={{ disableDefaultUI: true, zoomControl: true }}
              >
                <MarkerF position={locationCoordinates} />
              </GoogleMap>
            ) : null}
          </div>
          <p>
            <strong>Condição:</strong> {product.condition.replace("_", " ")}
          </p>
          <p>
            <strong>Categorias:</strong>{" "}
            {product.categories.map((category) => category.name).join(", ") ||
              "Sem categoria"}
          </p>

          {isOwner ? (
            <div className="owner-actions">
              <button
                type="button"
                className="owner-menu-button"
                aria-label="Mais opções do anúncio"
                aria-expanded={isOwnerMenuOpen}
                onClick={() => setIsOwnerMenuOpen((current) => !current)}
              >
                <span aria-hidden="true">...</span>
              </button>
              {isOwnerMenuOpen ? (
                <div className="owner-menu">
                  <button type="button" onClick={() => onEdit?.(product)}>
                    Editar anúncio
                  </button>
                  <button
                    type="button"
                    className="owner-menu-danger"
                    onClick={() => onDelete?.(product.id)}
                  >
                    Excluir anúncio
                  </button>
                  <button
                    type="button"
                    className="owner-menu-sold"
                    onClick={() => void markAsSold()}
                  >
                    Marcar como vendido
                  </button>
                </div>
              ) : null}
            </div>
          ) : (
            <button
              type="button"
              className="view-seller-button"
              onClick={() => onViewSeller?.(product.seller.id)}
            >
              Ver perfil do vendedor
            </button>
          )}
        </aside>
      </div>

      <div className="chat-panel">
        <ChatWindow
          productId={product.id}
          sellerId={product.seller.id}
          sellerName={product.seller.name}
        />
      </div>
    </div>
  );
}
