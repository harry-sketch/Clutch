import ResolutionPage from "../../../_components/market/ResolutionPage";

interface Props {
	params: Promise<{ marketPda: string }>;
}

export default async function MarketResolutionPage({ params }: Props) {
	const { marketPda } = await params;

	return <ResolutionPage marketPda={marketPda} />;
}
