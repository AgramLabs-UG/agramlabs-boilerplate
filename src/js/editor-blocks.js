// Block metadata (title, icon, attributes and defaults) lives in blocks/<name>/block.json
// and reaches the editor through the server-side registration in inc/blocks.php.
const { __ } = window.wp.i18n;
const { registerBlockType } = window.wp.blocks;
const { InspectorControls, RichText, useBlockProps } = window.wp.blockEditor;
const { Button, PanelBody, TextControl, TextareaControl } = window.wp.components;
const { createElement: el } = window.wp.element;

const setListItem = (items, index, key, value) => items.map((item, itemIndex) => (
	itemIndex === index ? { ...item, [key]: value } : item
));

const removeListItem = (items, index) => items.filter((item, itemIndex) => itemIndex !== index);

const editableList = ({ items, labels, fields, onChange, addItem }) => el(
	'div',
	{ className: 'ags-editor-list' },
	items.map((item, index) => el(
		'div',
		{ className: 'ags-editor-list__item', key: index },
		el('strong', null, `${labels.item} ${index + 1}`),
		fields.map((field) => el(
			field.type === 'textarea' ? TextareaControl : TextControl,
			{
				key: field.key,
				label: field.label,
				value: item[field.key] || '',
				onChange: (value) => onChange(setListItem(items, index, field.key, value))
			}
		)),
		el(
			Button,
			{
				isDestructive: true,
				variant: 'secondary',
				onClick: () => onChange(removeListItem(items, index))
			},
			labels.remove
		)
	)),
	el(
		Button,
		{
			variant: 'primary',
			onClick: () => onChange([...items, addItem])
		},
		labels.add
	)
);

const sectionEdit = ({ attributes, setAttributes, config }) => {
	const blockProps = useBlockProps({ className: `ags-editor-block ags-editor-block--${config.slug}` });
	const items = attributes[config.listKey] || [];

	return el(
		'section',
		blockProps,
		el(InspectorControls, null, el(
			PanelBody,
			{ title: __('Block content', 'agramlabs'), initialOpen: true },
			editableList({
				items,
				labels: config.labels,
				fields: config.fields,
				addItem: config.addItem,
				onChange: (value) => setAttributes({ [config.listKey]: value })
			})
		)),
		el(RichText, {
			tagName: 'h2',
			placeholder: config.headingPlaceholder,
			value: attributes.heading,
			onChange: (heading) => setAttributes({ heading }),
			allowedFormats: []
		}),
		el(
			'div',
			{ className: 'ags-editor-block__preview' },
			items.map((item, index) => el(
				'article',
				{ className: 'ags-editor-card', key: index },
				el('strong', null, item[config.previewTitle] || `${config.labels.item} ${index + 1}`),
				el('p', null, item[config.previewText] || '')
			))
		)
	);
};

registerBlockType('agramlabs/faq', {
	edit: (props) => sectionEdit({
		...props,
		config: {
			slug: 'faq',
			listKey: 'items',
			headingPlaceholder: __('FAQ heading', 'agramlabs'),
			labels: { item: __('Question', 'agramlabs'), add: __('Add question', 'agramlabs'), remove: __('Remove question', 'agramlabs') },
			fields: [
				{ key: 'question', label: __('Question', 'agramlabs') },
				{ key: 'answer', label: __('Answer', 'agramlabs'), type: 'textarea' }
			],
			addItem: { question: '', answer: '' },
			previewTitle: 'question',
			previewText: 'answer'
		}
	}),
	save: () => null
});

registerBlockType('agramlabs/slider', {
	edit: (props) => sectionEdit({
		...props,
		config: {
			slug: 'slider',
			listKey: 'slides',
			headingPlaceholder: __('Slider heading', 'agramlabs'),
			labels: { item: __('Slide', 'agramlabs'), add: __('Add slide', 'agramlabs'), remove: __('Remove slide', 'agramlabs') },
			fields: [
				{ key: 'title', label: __('Title', 'agramlabs') },
				{ key: 'text', label: __('Text', 'agramlabs'), type: 'textarea' },
				{ key: 'imageUrl', label: __('Image URL', 'agramlabs') },
				{ key: 'imageAlt', label: __('Image alt text', 'agramlabs') }
			],
			addItem: { title: '', text: '', imageUrl: '', imageAlt: '' },
			previewTitle: 'title',
			previewText: 'text'
		}
	}),
	save: () => null
});

registerBlockType('agramlabs/testimonials', {
	edit: (props) => sectionEdit({
		...props,
		config: {
			slug: 'testimonials',
			listKey: 'items',
			headingPlaceholder: __('Testimonials heading', 'agramlabs'),
			labels: { item: __('Testimonial', 'agramlabs'), add: __('Add testimonial', 'agramlabs'), remove: __('Remove testimonial', 'agramlabs') },
			fields: [
				{ key: 'quote', label: __('Quote', 'agramlabs'), type: 'textarea' },
				{ key: 'name', label: __('Name', 'agramlabs') },
				{ key: 'meta', label: __('Role / company', 'agramlabs') }
			],
			addItem: { quote: '', name: '', meta: '' },
			previewTitle: 'name',
			previewText: 'quote'
		}
	}),
	save: () => null
});

registerBlockType('agramlabs/card-grid', {
	edit: (props) => sectionEdit({
		...props,
		config: {
			slug: 'card-grid',
			listKey: 'cards',
			headingPlaceholder: __('Card grid heading', 'agramlabs'),
			labels: { item: __('Card', 'agramlabs'), add: __('Add card', 'agramlabs'), remove: __('Remove card', 'agramlabs') },
			fields: [
				{ key: 'icon', label: __('Icon / label', 'agramlabs') },
				{ key: 'title', label: __('Title', 'agramlabs') },
				{ key: 'text', label: __('Text', 'agramlabs'), type: 'textarea' },
				{ key: 'url', label: __('URL', 'agramlabs') }
			],
			addItem: { icon: '', title: '', text: '', url: '' },
			previewTitle: 'title',
			previewText: 'text'
		}
	}),
	save: () => null
});

registerBlockType('agramlabs/contact-section', {
	edit: ({ attributes, setAttributes }) => {
		const blockProps = useBlockProps({ className: 'ags-editor-block ags-editor-block--contact' });

		return el(
			'section',
			blockProps,
			el(InspectorControls, null, el(
				PanelBody,
				{ title: __('Contact settings', 'agramlabs'), initialOpen: true },
				el(TextareaControl, {
					label: __('Text', 'agramlabs'),
					value: attributes.text,
					onChange: (text) => setAttributes({ text })
				}),
				el(TextControl, {
					label: __('Email', 'agramlabs'),
					value: attributes.email,
					onChange: (email) => setAttributes({ email })
				}),
				el(TextControl, {
					label: __('Phone', 'agramlabs'),
					value: attributes.phone,
					onChange: (phone) => setAttributes({ phone })
				}),
				el(TextControl, {
					label: __('Form shortcode', 'agramlabs'),
					value: attributes.formShortcode,
					onChange: (formShortcode) => setAttributes({ formShortcode })
				})
			)),
			el(RichText, {
				tagName: 'h2',
				placeholder: __('Contact heading', 'agramlabs'),
				value: attributes.heading,
				onChange: (heading) => setAttributes({ heading }),
				allowedFormats: []
			}),
			el('p', null, attributes.text),
			el('p', null, attributes.email),
			el('p', null, attributes.phone)
		);
	},
	save: () => null
});
